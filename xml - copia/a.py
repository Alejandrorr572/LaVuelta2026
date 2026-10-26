import xml.etree.ElementTree as ET
import math

def calcular_distancia(lat1, lon1, lat2, lon2):
    """Calcula la distancia en kilómetros entre dos coordenadas usando la fórmula de Haversine."""
    R = 6371.0 # Radio de la Tierra en km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

def procesar_gpx_a_xml(archivo_gpx, archivo_salida, num_puntos_deseados=150):
    # Definir el espacio de nombres (namespace) habitual en los GPX
    ns = {'gpx': 'http://www.topografix.com/GPX/1/0'}
    
    # Parsear el XML del GPX
    arbol = ET.parse(archivo_gpx)
    raiz = arbol.getroot()
    
    puntos = []
    # Extraer todos los trackpoints
    for trkpt in raiz.findall('.//gpx:trkpt', ns):
        lat = float(trkpt.attrib['lat'])
        lon = float(trkpt.attrib['lon'])
        
        # Buscar la elevación
        ele_nodo = trkpt.find('gpx:ele', ns)
        ele = float(ele_nodo.text) if ele_nodo is not None else 0.0
        print("Punto extraido: ",lat,lon,ele)
        
        puntos.append((lat, lon, ele))
        
    if not puntos:
        print("No se encontraron puntos en el GPX.")
        return

    # Calcular distancias acumuladas punto a punto para que sea exacto
    distancias_acumuladas = [0.0]
    for i in range(1, len(puntos)):
        lat1, lon1, _ = puntos[i-1]
        lat2, lon2, _ = puntos[i]
        dist = calcular_distancia(lat1, lon1, lat2, lon2)
        
        distancias_acumuladas.append(distancias_acumuladas[-1] + dist)
        print("Punto extraido: ",distancias_acumuladas[-1])

    # Calcular el "salto" para no meter miles de puntos y saturar el XML final
    salto = max(1, len(puntos) // num_puntos_deseados)

    # Generar el XML de salida
    with open(archivo_salida, 'w', encoding='utf-8') as f:
        f.write("<puntos_anonimos>\n")
        
        # Iterar aplicando el salto, pero asegurando incluir el primer y último punto
        indices_a_extraer = list(range(0, len(puntos), salto))
        if indices_a_extraer[-1] != len(puntos) - 1:
            indices_a_extraer.append(len(puntos) - 1)

        for i in indices_a_extraer:
            lat, lon, ele = puntos[i]
            dist = distancias_acumuladas[i]
            
            f.write("    <punto>\n")
            f.write("        <coordenadas>\n")
            f.write(f'            <longitud unidades="grados">{lon:.5f}</longitud>\n')
            f.write(f'            <latitud unidades="grados">{lat:.5f}</latitud>\n')
            f.write(f'            <altitud unidades="metros">{ele:.1f}</altitud>\n')
            f.write("        </coordenadas>\n")
            f.write(f'        <distancia unidades="km">{dist:.1f}</distancia>\n')
            f.write("    </punto>\n")

            print("Indice actual ", indices_a_extraer)
            
        f.write("</puntos_anonimos>\n")
        
    print(f"Procesamiento completado. Se han extraído {len(indices_a_extraer)} puntos en '{archivo_salida}'.")

# Ejecución del script
if __name__ == "__main__":
    # Nombres de tus archivos
    archivo_entrada = "stage-17-route.gpx"
    archivo_salida = "puntos_anonimos.xml"
    
    procesar_gpx_a_xml(archivo_entrada, archivo_salida, num_puntos_deseados=150)