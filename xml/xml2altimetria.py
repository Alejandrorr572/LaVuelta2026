import xml.etree.ElementTree as ET
import os

class GeneradorAltimetria:
    def __init__(self, archivo_xml, archivo_svg):
        self.archivo_xml = archivo_xml
        self.archivo_svg = archivo_svg
        self.ns = {'u': 'http://www.uniovi.es'}
        self.puntos = [] 
        self.max_dist = 0
        self.max_alt = 0

    def procesar(self):
        """Método principal que coordina la extracción y generación del SVG."""
        self._extraer_datos()
        if self.puntos:
            self._generar_svg()
            print(f"El archivo '{self.archivo_svg}' se ha generado exitosamente.")
        else:
            print("No se encontraron puntos para generar la altimetría.")

    def _extraer_datos(self):
        """Extrae la información de distancia, altitud y nombre utilizando XPath."""
        arbol = ET.parse(self.archivo_xml)
        raiz = arbol.getroot()

        for punto in raiz.findall('.//u:puntos_anonimos/u:punto', self.ns):
            dist = float(punto.find('u:distancia', self.ns).text)
            alt = float(punto.find('u:coordenadas/u:altitud', self.ns).text)
            
            nombre_nodo = punto.find('u:nombre', self.ns)
            nombre = nombre_nodo.text if nombre_nodo is not None else ""
            
            self.puntos.append({'dist': dist, 'alt': alt, 'nombre': nombre})

        for hito in raiz.findall('.//u:hitos/*', self.ns):
            dist = float(hito.find('u:distancia', self.ns).text)
            alt = float(hito.find('u:coordenadas/u:altitud', self.ns).text)
            nombre = hito.find('u:nombre_hito', self.ns).text
            
            self.puntos.append({'dist': dist, 'alt': alt, 'nombre': nombre})
            
        salida = raiz.find('.//u:lugar_salida/u:coordenadas', self.ns)
        if salida is not None:
            alt = float(salida.find('u:altitud', self.ns).text)
            self.puntos.append({'dist': 0.0, 'alt': alt, 'nombre': 'Salida'})

        meta = raiz.find('.//u:lugar_meta/u:coordenadas', self.ns)
        if meta is not None:
            dist = float(raiz.find('u:longitud_etapa', self.ns).text)
            alt = float(meta.find('u:altitud', self.ns).text)
            self.puntos.append({'dist': dist, 'alt': alt, 'nombre': 'Meta'})

        self.puntos.sort(key=lambda p: p['dist'])

        puntos_unicos = []
        vistos = set()
        for p in self.puntos:
            if p['dist'] not in vistos:
                vistos.add(p['dist'])
                puntos_unicos.append(p)
            elif p['nombre']: 
                puntos_unicos[-1]['nombre'] = p['nombre']
                
        self.puntos = puntos_unicos

        self.max_dist = max(p['dist'] for p in self.puntos)
        self.max_alt = max(p['alt'] for p in self.puntos)

    def _generar_svg(self):
        """Construye el árbol DOM del SVG con el perfil, relleno, ejes y textos."""
        ancho_total = 1400
        alto_total = 600
        margen_izq = 80
        margen_der = 50
        margen_sup = 50
        margen_inf = 200

        ancho_grafico = ancho_total - margen_izq - margen_der
        alto_grafico = alto_total - margen_sup - margen_inf

        ET.register_namespace('', "http://www.w3.org/2000/svg")
        svg = ET.Element('svg', xmlns="http://www.w3.org/2000/svg", version="2.0", 
                         width=str(ancho_total), height=str(alto_total))

        ET.SubElement(svg, 'rect', x="0", y="0", width=str(ancho_total), height=str(alto_total), fill="white")

        y_suelo = margen_sup + alto_grafico
        ET.SubElement(svg, 'line', 
                      x1=str(margen_izq), y1=str(y_suelo), 
                      x2=str(margen_izq + ancho_grafico), y2=str(y_suelo), 
                      stroke="black", **{"stroke-width": "2"})
        
        ET.SubElement(svg, 'line', 
                      x1=str(margen_izq), y1=str(margen_sup), 
                      x2=str(margen_izq), y2=str(y_suelo), 
                      stroke="black", **{"stroke-width": "2"})

        puntos_svg = []
        textos = []

        altitud_escala_max = self.max_alt * 1.1 

        for p in self.puntos:
            x = margen_izq + (p['dist'] / self.max_dist) * ancho_grafico if self.max_dist > 0 else margen_izq
            y = margen_sup + alto_grafico - (p['alt'] / altitud_escala_max) * alto_grafico if altitud_escala_max > 0 else y_suelo
            
            puntos_svg.append(f"{x},{y}")

            if p['nombre']:
                textos.append((x, y, p['nombre']))

        puntos_suelo = puntos_svg.copy()
        puntos_suelo.append(f"{margen_izq + ancho_grafico},{y_suelo}")
        puntos_suelo.append(f"{margen_izq},{y_suelo}")
        
        ET.SubElement(svg, 'polygon', points=" ".join(puntos_suelo), fill="#87CEEB", stroke="none")

        ET.SubElement(svg, 'polyline', points=" ".join(puntos_svg), fill="none", stroke="red", **{"stroke-width": "3"})

        pasos_y = 5
        for i in range(pasos_y + 1):
            altitud_etiqueta = altitud_escala_max * (i / pasos_y)
            y_coord = y_suelo - (i / pasos_y) * alto_grafico
            
            ET.SubElement(svg, 'line', 
                          x1=str(margen_izq), y1=str(y_coord), 
                          x2=str(margen_izq + ancho_grafico), y2=str(y_coord), 
                          stroke="lightgray", **{"stroke-dasharray": "4"})
            
            txt_eje_y = ET.SubElement(svg, 'text', x=str(margen_izq - 10), y=str(y_coord + 5), 
                                      **{"text-anchor": "end", "font-size": "14", "font-family": "Arial"})
            txt_eje_y.text = f"{int(altitud_etiqueta)}m"

        for (x, y, nombre) in textos:
            ET.SubElement(svg, 'line', 
                          x1=str(x), y1=str(y), 
                          x2=str(x), y2=str(y_suelo), 
                          stroke="gray", **{"stroke-dasharray": "4"})
            
            txt_elem = ET.SubElement(svg, 'text', x=str(x), y=str(y_suelo + 15), 
                                     style="writing-mode: tb; glyph-orientation-vertical: 0;", 
                                     **{"font-family": "Arial", "font-size": "14"})
            txt_elem.text = nombre

        titulo = ET.SubElement(svg, 'text', x=str(ancho_total / 2), y="30", 
                               **{"text-anchor": "middle", "font-size": "24", "font-family": "Arial", "font-weight": "bold"})
        titulo.text = "Altimetría de la Etapa"

        arbol = ET.ElementTree(svg)
        if hasattr(ET, 'indent'):
            ET.indent(arbol, space="  ", level=0)
        arbol.write(self.archivo_svg, encoding="utf-8", xml_declaration=True)

if __name__ == "__main__":
    base_dir = os.path.dirname(os.path.abspath(__file__))
    file_path = os.path.join(base_dir, 'etapaEsquema.xml')
    svg_path = os.path.join(base_dir, 'altimetria.svg')
    
    generador = GeneradorAltimetria(file_path, svg_path)
    generador.procesar()