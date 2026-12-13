<?php
declare(strict_types=1);

require_once 'controladorAdmin.php';

$controlador = new ControladorAdmin();
$contenidoMain = $controlador->obtenerContenidoMain();
?>
<!DOCTYPE HTML>

<html lang="es">
<head>
    <!-- Datos que describen el documento -->
    <meta charset="UTF-8" />
    <title>LaVuelta2026: Administración</title>

    <meta name="author" content="Alejandro Rivada Rodríguez" />
    <meta name="description" content="Administración de la base de datos del proyecto LaVuelta2026" />

    <meta name ="viewport" content ="width=device-width, initial-scale=1.0" />

    <!--Enlace a las hojas de estilo-->
    <link rel="stylesheet" type="text/css" href="../estilo/estilo.css" />
    <link rel="stylesheet" type="text/css" href="../estilo/layout.css" />

    <!--Favicon del proyecto-->
    <link rel="icon" type="image/png" href="../multimedia/image/faviconV2.png" sizes="32x32" />

    <!--Script del menú para móviles-->
    <script src="../js/menu.js" defer></script>

    <!--Script del buscador-->
    <script src="../js/buscador.js" defer></script>
</head>

<body>
   <!-- contenido de admin.php  -->
    <header>
        <h1><a href="../index.html" title="Página principal de La Vuelta 2026">LaVuelta2026</a></h1>
        <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>
        <nav>
        <a href="../index.html" title="Página principal de La Vuelta 2026">Inicio</a>
        <a href="../ciclista.html" title="Información del ciclista">Ciclista</a>
        <a href="../equipo.html" title="Información del equipo">Equipo</a>
        <a href="../etapa.html" title="Información de la etapa asignada">Etapa</a>
        <a href="../meteorologia.html" title="Información del tiempo para la etapa">Meteorología</a>
        <a href="../clasificaciones.php" title="Clasificaciones de la etapa y generales">Clasificaciones</a>
        <a href="../juegos.html" title="Juegos interactivos de la etapa">Juegos</a>
        <a href="../ayuda.html" title="Ayuda general sobre el uso del sitio web">Ayuda</a>
        </nav>
    </header>

    <!-- Herramientas -->
    <div>
        <search aria-label="Buscador">
            <label for="busqueda"><img src="../multimedia/image/buscador.png" width="16" height="16" alt="icono lupa" /></label>
            <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar…" />
        </search>
        <a href="admin.php" aria-current="page" title="Zona privada de administración de la base de datos"><img src="../multimedia/admin.png" alt="icono admin" width="16" height="16" /> Admin</a>
    </div>

    <nav aria-label="migas">
        <ol>
            <li><a href="../index.html" title="Página principal de La Vuelta 2026">Inicio</a></li>
            <li>&gt;&gt;</li>
            <li>Admin</li>
        </ol>
    </nav>

    <main>
        <?= $contenidoMain ?>
    </main>

    <footer>
        <p>Alejandro Rivada Rodríguez</p>
        <address>
            <a href="mailto:UO295528@uniovi.es">UO295528@uniovi.es</a>
        </address>
    </footer>

</body>
</html>
