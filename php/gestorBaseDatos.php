<?php
/*
 * Clase GestorBaseDatos - Capa de Modelo y Persistencia (LaVuelta2026)
 *
 * Gestiona la conexión con el servidor MySQL, la creación y mantenimiento de la
 * base de datos en Tercera Forma Normal (3FN), la importación de datos desde
 * ficheros heterogéneos (SQL, CSV, JSON y XML), la extracción web mediante scraping
 * y las consultas SQL necesarias para generar las clasificaciones oficiales de LaVuelta 2026.
 *
 * v1 - Jaime Solís Martínez
 * v2 - B. Cristina Pelayo García-Bustelo
 */

declare(strict_types=1);
require_once 'scraper.php';

class GestorBaseDatos
{
    /* URL base que contiene las clasificaciones para usar en el scraper */
    private string $urlBaseEtapa = "https://www.lavuelta.es/es/clasificaciones/etapa-";

    private string $server;
    private string $username;
    private string $password;
    private string $database;

    public function __construct()
    {
        $this->server = "localhost";
        $this->username = "DBUSERSEW";
        $this->password = "DBPSWDSEW";
        $this->database = "lavuelta2026";
    }

    /* Establece una conexión con el servidor de bases de datos MySQL */
    private function conectarServidor(): mysqli
    {
        try {
            return new mysqli($this->server, $this->username, $this->password);
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con el servidor de base de datos: " . $e->getMessage());
        }
    }

    /* Establece una conexión con la base de datos */
    private function conectarBaseDatos(): mysqli
    {
        try {
            $conexion = new mysqli($this->server, $this->username, $this->password, $this->database);
            $conexion->set_charset("utf8mb4"); /* Codificación de caracteres para nombres con tildes */
            return $conexion;
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con la base de datos '{$this->database}': " . $e->getMessage());
        }
    }

    /* Lee y valida el contenido de un archivo .sql ubicado en la carpeta scripts-SQL */
    private function leerScriptSQL(string $nombreScript): string
    {
        $ruta = __DIR__ . "/scripts-SQL/" . $nombreScript;

        if (!file_exists($ruta)) {
            throw new Exception("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false) {
            throw new Exception("No se pudo leer el contenido de '$ruta'.");
        }

        return $contenido;
    }

    /* Crea la base de datos y todas sus tablas ejecutando el script SQL inicial */
    public function crearBaseDatos(): string
    {
        $conexion = null;

        try {
            $script = $this->leerScriptSQL("crearBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();

            $conexion->multi_query($script);
            do {
                $resultado = $conexion->store_result();
                if ($resultado instanceof mysqli_result) {
                    $resultado->free();
                }
            } while ($conexion->next_result());

            return "Base de datos '{$this->database}' creada correctamente.";
        } catch (Exception $e) {
            return "Error al crear la base de datos: " . $e->getMessage();
        } finally {
            $conexion?->close();
        }
    }

    /* Elimina por completo la base de datos (estructura y datos) ejecutando el script SQL de borrado */
    public function borrarBaseDatos(): string
    {
        $conexion = null;

        try {
            $script = $this->leerScriptSQL("borrarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();

            $conexion->multi_query($script);
            do {
                $resultado = $conexion->store_result();
                if ($resultado instanceof mysqli_result) {
                    $resultado->free();
                }
            } while ($conexion->next_result());

            return "Base de datos '{$this->database}' borrada correctamente.";
        } catch (Exception $e) {
            return "Error al borrar la base de datos: " . $e->getMessage();
        } finally {
            $conexion?->close();
        }
    }

    /* Vacía el contenido de todas las tablas ejecutando el script SQL de reinicialización */
    public function inicializarBaseDatos(): string
    {
        $conexion = null;

        try {
            $script = $this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();

            $conexion->multi_query($script);
            do {
                $resultado = $conexion->store_result();
                if ($resultado instanceof mysqli_result) {
                    $resultado->free();
                }
            } while ($conexion->next_result());

            return "Base de datos '{$this->database}' reinicializada correctamente (tablas vacías).";
        } catch (Exception $e) {
            return "Error al reinicializar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->query("SET FOREIGN_KEY_CHECKS = 1");
                $conexion->close();
            }
        }
    }

    /* Carga la información de las 21 etapas de la carrera desde el archivo en formato CSV (etapas.csv) */
    public function cargarCSV(): string
    {
        $fichero = null;
        $conexion = null;
        $sentencia = null;

        try {
            $ruta = __DIR__ . "/etapas.csv";
            $fichero = fopen($ruta, "r");
            if ($fichero === false) {
                $fichero = null;
                throw new Exception("No se pudo abrir el archivo '$ruta'.");
            }

            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarEtapa.sql"));

            fgetcsv($fichero, 0, ";", "\"", "\\");

            $insertadas = 0;
            while (($linea = fgetcsv($fichero, 0, ";", "\"", "\\")) !== false) {
                if (count($linea) < 5) {
                    continue;
                }

                $etapa = (int) $linea[0];
                $fecha = trim($linea[1]);
                $salida = trim($linea[2]);
                $llegada = trim($linea[3]);
                $kilometros = (float) trim(str_ireplace("km", "", $linea[4]));

                $sentencia->bind_param("isssd", $etapa, $fecha, $salida, $llegada, $kilometros);
                $sentencia->execute();
                $insertadas++;
            }

            return "Se han cargado $insertadas etapas desde etapas.csv.";
        } catch (Exception $e) {
            return "Error al cargar las etapas (CSV): " . $e->getMessage();
        } finally {
            if ($fichero !== null) {
                fclose($fichero);
            }
            $sentencia?->close();
            $conexion?->close();
        }
    }

    /* Carga los equipos y sus corredores desde el archivo en formato JSON (lavuelta.json) */
    public function cargarJSON(): string
    {
        $conexion = null;
        $sentenciaEquipo = null;
        $sentenciaCorredor = null;

        try {
            $ruta = __DIR__ . "/../js/lavuelta.json";
            $contenido = file_get_contents($ruta);
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo '$ruta'.");
            }

            $datos = json_decode($contenido, true, 512, JSON_THROW_ON_ERROR);
            if (!isset($datos["equipos"]) || !is_array($datos["equipos"])) {
                throw new Exception("El archivo lavuelta.json no contiene la lista de equipos.");
            }

            $conexion = $this->conectarBaseDatos();
            $sentenciaEquipo = $conexion->prepare($this->leerScriptSQL("insertarEquipo.sql"));
            $sentenciaCorredor = $conexion->prepare($this->leerScriptSQL("insertarCorredor.sql"));

            $numEquipos = 0;
            $numCorredores = 0;
            foreach ($datos["equipos"] as $indice => $equipo) {
                $idEquipo = $indice + 1;
                $codigoUci = $equipo["codigo_uci"];
                $nombreEquipo = $equipo["nombre"];

                $sentenciaEquipo->bind_param("iss", $idEquipo, $codigoUci, $nombreEquipo);
                $sentenciaEquipo->execute();
                $numEquipos++;

                foreach ($equipo["corredores"] as $corredor) {
                    $dorsal = (int) $corredor["dorsal"];
                    $nombre = trim($corredor["nombre"] . " " . $corredor["apellidos"]);
                    $nacionalidad = $corredor["nacionalidad_codigo"];

                    $sentenciaCorredor->bind_param("issi", $dorsal, $nombre, $nacionalidad, $idEquipo);
                    $sentenciaCorredor->execute();
                    $numCorredores++;
                }
            }

            return "Se han cargado $numEquipos equipos y $numCorredores corredores desde lavuelta.json.";
        } catch (Exception $e) {
            return "Error al cargar los equipos y corredores (JSON): " . $e->getMessage();
        } finally {
            $sentenciaEquipo?->close();
            $sentenciaCorredor?->close();
            $conexion?->close();
        }
    }

    /* Carga los abandonos de la carrera desde el archivo en formato XML (abandonos.xml) */
    public function cargarXML(): string
    {
        $conexion = null;
        $sentencia = null;

        try {
            $ruta = __DIR__ . "/abandonos.xml";
            $contenido = file_get_contents($ruta);
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo '$ruta'.");
            }

            $xml = new SimpleXMLElement($contenido);

            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarAbandono.sql"));

            $insertados = 0;
            foreach ($xml->etapa as $etapa) {
                $numEtapa = (int) $etapa["numero"];

                foreach ($etapa->abandono as $abandono) {
                    $dorsal = (int) $abandono["dorsal"];
                    $motivo = trim((string) $abandono);

                    $sentencia->bind_param("iis", $dorsal, $numEtapa, $motivo);
                    $sentencia->execute();
                    $insertados++;
                }
            }

            return "Se han cargado $insertados abandonos desde abandonos.xml.";
        } catch (Exception $e) {
            return "Error al cargar los abandonos (XML): " . $e->getMessage();
        } finally {
            $sentencia?->close();
            $conexion?->close();
        }
    }

    /* Llama al scraper para obtener los corredores clasificados en una etapa concreta */
    /* Para la etapa 21 los datos se leen de etapa21.csv */
    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {
            $fichero = null;

            try {
                $ruta = __DIR__ . "/etapa21.csv";
                $fichero = fopen($ruta, "r");
                if ($fichero === false) {
                    $fichero = null;
                    throw new Exception("No se pudo abrir el archivo '$ruta'.");
                }

                fgetcsv($fichero, 0, ";", "\"", "\\");

                $corredores = [];
                while (($linea = fgetcsv($fichero, 0, ";", "\"", "\\")) !== false) {
                    if (count($linea) < 8) {
                        continue;
                    }
                    $corredores[] = new Corredor(
                        trim($linea[0]),
                        trim($linea[1]),
                        trim($linea[2]),
                        trim($linea[3]),
                        trim($linea[4]),
                        trim($linea[5]),
                        trim($linea[6]),
                        trim($linea[7])
                    );
                }

                return $corredores;
            } catch (Exception $e) {
                throw new Exception("Error al leer la etapa 21 (etapa21.csv): " . $e->getMessage());
            } finally {
                if ($fichero !== null) {
                    fclose($fichero);
                }
            }
        }

        $scraper = new ScraperVuelta($this->urlBaseEtapa . $numEtapa);
        return $scraper->procesar();
    }

    /* Vacía las clasificaciones previas y carga desde la etapa 1 hasta la etapa indicada utilizando el método descargarDatosEtapa */
    public function obtenerClasificacionEtapas(int $etapa): string
    {
        set_time_limit(600);

        $conexion = null;
        $sentencia = null;

        try {
            $conexion = $this->conectarBaseDatos();
            $conexion->query($this->leerScriptSQL("vaciarClasificacionEtapa.sql"));

            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarClasificacionEtapa.sql"));

            $insertados = 0;
            $etapasSinDatos = [];
            for ($numEtapa = 1; $numEtapa <= $etapa; $numEtapa++) {
                $insertadosEtapa = 0;

                foreach ($this->descargarDatosEtapa($numEtapa) as $corredor) {
                    if (!ctype_digit($corredor->dorsal) || !ctype_digit($corredor->puesto) || (int) $corredor->dorsal === 0) {
                        continue;
                    }

                    $dorsal = (int) $corredor->dorsal;
                    $posicion = (int) $corredor->puesto;
                    $tiempo = $this->tiempoEnSegundos($corredor->tiempo);
                    $bonificacion = $this->tiempoEnSegundos($corredor->bonificacion);
                    $penalizacion = $this->tiempoEnSegundos($corredor->penalizacion);

                    $sentencia->bind_param("iiiiii", $numEtapa, $dorsal, $posicion, $tiempo, $bonificacion, $penalizacion);
                    $sentencia->execute();
                    $insertadosEtapa++;
                }

                if ($insertadosEtapa === 0) {
                    $etapasSinDatos[] = $numEtapa;
                }
                $insertados += $insertadosEtapa;
            }

            $mensaje = "Se han cargado $insertados resultados de las etapas 1 a $etapa.";
            if (!empty($etapasSinDatos)) {
                $mensaje .= " Etapas sin clasificación publicada: " . implode(", ", $etapasSinDatos) . ".";
            }
            return $mensaje;
        } catch (Exception $e) {
            return "Error al obtener las clasificaciones de las etapas: " . $e->getMessage();
        } finally {
            $sentencia?->close();
            $conexion?->close();
        }
    }

    /* Método que abre una única conexión, detecta cual es la última etapa y devuelve todos los datos de las clasificaciones */
    public function obtenerDatosClasificaciones(): array
    {
        $datos = [
            'etapaActual' => 0,
            'infoEtapa'   => '',
            'etapa'       => [],
            'general'     => [],
            'equipos'     => []
        ];

        $conexion = null;

        try {
            $conexion = $this->conectarBaseDatos();

            $resultado = $conexion->query($this->leerScriptSQL("consultarUltimaEtapa.sql"));
            $fila = $resultado->fetch_assoc();
            $resultado->free();

            $etapaActual = (int) ($fila['ultima'] ?? 0);
            if ($etapaActual === 0) {
                return $datos;
            }

            $datos['etapaActual'] = $etapaActual;
            $datos['infoEtapa'] = $this->obtenerInfoEtapa($conexion, $etapaActual);
            $datos['etapa'] = $this->obtenerClasificacionEtapaIndividual($conexion, $etapaActual);
            $datos['general'] = $this->obtenerClasificacionGeneral($conexion, $etapaActual);
            $datos['equipos'] = $this->obtenerClasificacionEquipos($conexion, $etapaActual);

            return $datos;
        } catch (Exception $e) {
            throw new Exception("Error al consultar las clasificaciones: " . $e->getMessage());
        } finally {
            $conexion?->close();
        }
    }

    /* Devuelve el texto ("Salida > Llegada - dd/mm/aaaa") de una etapa concreta */
    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarInfoEtapa.sql"));

        try {
            $sentencia->bind_param("i", $etapa);
            $sentencia->execute();
            $fila = $sentencia->get_result()->fetch_assoc();
        } finally {
            $sentencia->close();
        }

        if ($fila === null || $fila === false) {
            return "";
        }

        $fecha = DateTime::createFromFormat("Y-m-d", $fila['fecha']);
        $fechaTexto = $fecha !== false ? $fecha->format("d/m/Y") : $fila['fecha'];

        return $fila['salida'] . " > " . $fila['llegada'] . " - " . $fechaTexto;
    }

    /* Clasificación individual de una etapa concreta */
    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEtapa.sql"));

        try {
            $sentencia->bind_param("i", $etapa);
            $sentencia->execute();
            $resultado = $sentencia->get_result();

            $clasificacion = [];
            while ($fila = $resultado->fetch_assoc()) {
                $clasificacion[] = [
                    'posicion'     => (int) $fila['posicion'],
                    'dorsal'       => (int) $fila['dorsal'],
                    'ciclista'     => (string) $fila['ciclista'],
                    'nacionalidad' => (string) $fila['nacionalidad'],
                    'equipo'       => (string) $fila['equipo'],
                    'tiempo'       => (string) $fila['tiempo']
                ];
            }

            return $clasificacion;
        } finally {
            $sentencia->close();
        }
    }

    /* Clasificación general individual acumulada hasta $hastaEtapa */
    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionGeneral.sql"));

        try {
            $sentencia->bind_param("ii", $hastaEtapa, $hastaEtapa);
            $sentencia->execute();
            $resultado = $sentencia->get_result();

            $clasificacion = [];
            $posicion = 1;
            while ($fila = $resultado->fetch_assoc()) {
                $segundos = (int) $fila['total_segundos'];
                $clasificacion[] = [
                    'posicion'     => $posicion++,
                    'dorsal'       => (int) $fila['dorsal'],
                    'ciclista'     => (string) $fila['ciclista'],
                    'nacionalidad' => (string) $fila['nacionalidad'],
                    'equipo'       => (string) $fila['equipo'],
                    'tiempo'       => sprintf("%02d:%02d:%02d", intdiv($segundos, 3600), intdiv($segundos % 3600, 60), $segundos % 60)
                ];
            }

            return $clasificacion;
        } finally {
            $sentencia->close();
        }
    }

    /* Clasificación general por equipos hasta $hastaEtapa (suma de los 3 mejores tiempos por etapa) */
    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEquipos.sql"));

        try {
            $sentencia->bind_param("i", $hastaEtapa);
            $sentencia->execute();
            $resultado = $sentencia->get_result();

            $tiempos = [];
            $equipos = [];
            while ($fila = $resultado->fetch_assoc()) {
                $idEquipo = (int) $fila['id_equipo'];
                $tiempos[(int) $fila['etapa']][$idEquipo][] = (int) $fila['tiempo_segundos'];
                $equipos[$idEquipo] = [
                    'codigo_uci' => (string) $fila['codigo_uci'],
                    'equipo'     => (string) $fila['equipo']
                ];
            }
        } finally {
            $sentencia->close();
        }

        $totales = [];
        foreach ($tiempos as $tiemposEtapa) {
            foreach ($tiemposEtapa as $idEquipo => $tiemposEquipo) {
                $totales[$idEquipo] = ($totales[$idEquipo] ?? 0) + array_sum(array_slice($tiemposEquipo, 0, 3));
            }
        }
        asort($totales);

        $clasificacion = [];
        $posicion = 1;
        foreach ($totales as $idEquipo => $segundos) {
            $clasificacion[] = [
                'posicion'   => $posicion++,
                'codigo_uci' => $equipos[$idEquipo]['codigo_uci'],
                'equipo'     => $equipos[$idEquipo]['equipo'],
                'tiempo'     => sprintf("%02d:%02d:%02d", intdiv($segundos, 3600), intdiv($segundos % 3600, 60), $segundos % 60)
            ];
        }

        return $clasificacion;
    }


    /* Convierte cadenas de tiempo ("04h 58' 01''", "B : 10''") a segundos enteros */
    private function tiempoEnSegundos(string $tiempo): int
    {
        $limpio = trim(str_replace(['B :', 'P :', '+', 'h', "''", "'"], ' ', $tiempo));

        if ($limpio === '' || $limpio === '-') {
            return 0;
        }

        $partes = array_map('intval', preg_split('/\s+/', $limpio));

        if (count($partes) === 3) {
            return ($partes[0] * 3600) + ($partes[1] * 60) + $partes[2];
        }
        if (count($partes) === 2) {
            return ($partes[0] * 60) + $partes[1];
        }

        return $partes[0] ?? 0;
    }

} // Fin de la clase GestorBaseDatos
