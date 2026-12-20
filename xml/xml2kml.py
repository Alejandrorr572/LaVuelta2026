import xml.etree.ElementTree as ET
import os

class GeneradorKML:
    def __init__(self, archivo_xml, archivo_kml):
        self.archivo_xml = archivo_xml
        self.archivo_kml = archivo_kml
        self.ns = {'u': 'http://www.uniovi.es'}
        self.arbol_xml = ET.parse(self.archivo_xml)
        self.raiz_xml = self.arbol_xml.getroot()
        ET.register_namespace('', "http://www.opengis.net/kml/2.2")
        self.raiz_kml = ET.Element('kml', xmlns="http://www.opengis.net/kml/2.2")
        self.doc_kml = ET.SubElement(self.raiz_kml, 'Document')
        
        nombre_doc = ET.SubElement(self.doc_kml, 'name')
        nombre_doc.text = "Planimetría de la Etapa"
        
        desc_doc = ET.SubElement(self.doc_kml, 'description')
        desc_doc.text = "Puntos y trazado generados usando el árbol DOM de ElementTree"

    def procesar(self):
        self._crear_estilos()
        coordenadas_ruta = []

        salida = self.raiz_xml.find('.//u:lugar_salida/u:coordenadas', self.ns)
        if salida is not None:
            coords = self._extraer_coordenadas(salida)
            coordenadas_ruta.append(coords)
            self._agregar_placemark("Salida de la Etapa", coords, "rojo")

        for puerto in self.raiz_xml.findall('.//u:hitos/u:puerto_montana', self.ns):
            nombre = puerto.find('u:nombre_hito', self.ns).text
            coords_nodo = puerto.find('u:coordenadas', self.ns)
            coords = self._extraer_coordenadas(coords_nodo)
            self._agregar_placemark(f"Puerto: {nombre}", coords, "verde")

        for sprint in self.raiz_xml.findall('.//u:hitos/u:sprint', self.ns):
            nombre = sprint.find('u:nombre_hito', self.ns).text
            coords_nodo = sprint.find('u:coordenadas', self.ns)
            coords = self._extraer_coordenadas(coords_nodo)
            self._agregar_placemark(f"Sprint: {nombre}", coords, "azul")

        puntos_anonimos = self.raiz_xml.findall('.//u:puntos_anonimos/u:punto', self.ns)

        for punto in puntos_anonimos:
            coords_nodo = punto.find('u:coordenadas', self.ns)
            coords = self._extraer_coordenadas(coords_nodo)
            
            coordenadas_ruta.append(coords)
            
            nombre_nodo = punto.find('u:nombre', self.ns)
            if nombre_nodo is not None:
                nombre = nombre_nodo.text
            else:
                nombre = "Punto en el km " + punto.find('u:distancia', self.ns).text
            self._agregar_placemark(nombre, coords, "amarillo")

        meta = self.raiz_xml.find('.//u:lugar_meta/u:coordenadas', self.ns)
        if meta is not None:
            coords = self._extraer_coordenadas(meta)
            coordenadas_ruta.append(coords)
            self._agregar_placemark("Meta de la Etapa", coords, "rojo")

        if coordenadas_ruta:
            self._agregar_linea_ruta("Trazado de la Etapa", coordenadas_ruta, "lineaTrazado")

        self._escribir_archivo()

    def _extraer_coordenadas(self, nodo):
        lon = nodo.find('u:longitud', self.ns).text
        lat = nodo.find('u:latitud', self.ns).text
        alt = nodo.find('u:altitud', self.ns).text
        return f"{lon},{lat},{alt}"

    def _crear_estilos(self):
        estilos = {
            'rojo': 'http://maps.google.com/mapfiles/ms/icons/red-dot.png',
            'verde': 'http://maps.google.com/mapfiles/ms/icons/green-dot.png',
            'azul': 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png',
            'amarillo': 'http://maps.google.com/mapfiles/ms/icons/yellow-dot.png'
        }
        for nombre_estilo, url in estilos.items():
            estilo = ET.SubElement(self.doc_kml, 'Style', id=nombre_estilo)
            icon_style = ET.SubElement(estilo, 'IconStyle')
            icono = ET.SubElement(icon_style, 'Icon')
            href = ET.SubElement(icono, 'href')
            href.text = url
        
        estilo_linea = ET.SubElement(self.doc_kml, 'Style', id="lineaTrazado")
        line_style = ET.SubElement(estilo_linea, 'LineStyle')
        color = ET.SubElement(line_style, 'color')
        color.text = "ff0000ff" 
        width = ET.SubElement(line_style, 'width')
        width.text = "4"

    def _agregar_placemark(self, nombre, coordenadas, estilo_id):
        pm = ET.SubElement(self.doc_kml, 'Placemark')
        
        name = ET.SubElement(pm, 'name')
        name.text = nombre
        
        style_url = ET.SubElement(pm, 'styleUrl')
        style_url.text = f"#{estilo_id}"
        
        punto = ET.SubElement(pm, 'Point')
        coords = ET.SubElement(punto, 'coordinates')
        coords.text = coordenadas

    def _agregar_linea_ruta(self, nombre, lista_coordenadas, estilo_id):
        pm = ET.SubElement(self.doc_kml, 'Placemark')
        
        name = ET.SubElement(pm, 'name')
        name.text = nombre
        
        style_url = ET.SubElement(pm, 'styleUrl')
        style_url.text = f"#{estilo_id}"
        
        ls = ET.SubElement(pm, 'LineString')
        tessellate = ET.SubElement(ls, 'tessellate')
        tessellate.text = "1"
        
        coords = ET.SubElement(ls, 'coordinates')
        coords.text = "\n" + "\n".join(lista_coordenadas) + "\n"

    def _escribir_archivo(self):
        arbol = ET.ElementTree(self.raiz_kml)
        
        if hasattr(ET, 'indent'):
            ET.indent(arbol, space="  ", level=0)
            
        arbol.write(self.archivo_kml, encoding="utf-8", xml_declaration=True)


if __name__ == "__main__":
    base_dir = os.path.dirname(os.path.abspath(__file__))
    file_path = os.path.join(base_dir, 'etapaEsquema.xml')
    generador = GeneradorKML(file_path, os.path.join(base_dir, 'etapa.kml'))
    generador.procesar()
    print("El archivo 'etapa.kml' se ha generado exitosamente mediante el árbol DOM.")