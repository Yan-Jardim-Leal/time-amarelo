"""Extrai as plantas dos pisos 1 a 4 do projeto SCI e detecta os equipamentos.

- Detectores ópticos: quadrados vermelhos (símbolo da legenda) achados na imagem.
- Extintores: rótulos "8A" e "CO2" no texto do PDF, com a posição de cada um.
Saída: JPGs recortados por piso e um JSON com as posições normalizadas (0 a 1).

Uso (precisa de pdftoppm/pdftotext do Poppler, numpy, Pillow e SciPy):
  python3 scripts/extrair-apresentacao.py projeto.pdf public/apresentacao \\
      src/data/apresentacao-deteccao.json /tmp/sci
"""
import json, os, re, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage

PDF = sys.argv[1]
OUT = sys.argv[2]          # pasta das imagens
JSON_OUT = sys.argv[3]     # arquivo JSON
TMP = sys.argv[4]
DPI = 100

# (andar, página, caixa em pontos: x0, y0, x1, y1)
PISOS = [
    ('Piso 1', 6, (180, 981, 2434, 1809)),
    ('Piso 2', 7, (204, 84, 2460, 852)),
    ('Piso 3', 7, (204, 972, 2484, 1752)),
    ('Piso 4', 8, (504, 228, 2436, 960)),
]

def palavras(pagina):
    html = os.path.join(TMP, f'bbox-{pagina}.html')
    if not os.path.exists(html):
        subprocess.run(['pdftotext', '-f', str(pagina), '-l', str(pagina), '-bbox', PDF, html], check=True)
    s = open(html, encoding='utf-8').read()
    return [(float(a), float(b), float(c), float(d), w) for a, b, c, d, w in re.findall(
        r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>', s)]

def render(pagina, caixa, nome):
    x0, y0, x1, y1 = caixa
    k = DPI / 72
    base = os.path.join(TMP, nome)
    subprocess.run(['pdftoppm', '-f', str(pagina), '-l', str(pagina), '-r', str(DPI),
                    '-x', str(int(x0 * k)), '-y', str(int(y0 * k)), '-W', str(int((x1 - x0) * k)), '-H', str(int((y1 - y0) * k)),
                    '-png', '-singlefile', PDF, base], check=True)
    return Image.open(base + '.png').convert('RGB')

def detectores(img):
    a = np.asarray(img).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    vermelho = (r > 190) & (g < 90) & (b < 90)
    lab, n = ndimage.label(ndimage.binary_dilation(vermelho, iterations=1))
    achados = []
    for k, sl in enumerate(ndimage.find_objects(lab), 1):
        h = sl[0].stop - sl[0].start
        w = sl[1].stop - sl[1].start
        # O símbolo do detector é um quadrado de ~15 a 26 px a 100 dpi
        if 13 <= w <= 28 and 13 <= h <= 28 and abs(w - h) <= 4:
            bloco = lab[sl] == k
            borda = np.concatenate([bloco[0], bloco[-1], bloco[:, 0], bloco[:, -1]]).mean()
            if borda > 0.55:  # quadrado fechado (contorno cheio), não um triângulo ou texto
                cy = (sl[0].start + sl[0].stop) / 2 / img.height
                cx = (sl[1].start + sl[1].stop) / 2 / img.width
                achados.append((round(cx, 4), round(cy, 4)))
    return achados

IGNORAR = re.compile(r'^(C_\d+|PA\d|TR\+TF|8A|CO2?|CDI|CDG.*|Piso \d|Zona Sem Interven.*|IC|Ut.*|In.*|ce.*|io.*|nd|ro|ib|P|\.|Util.*|Proib.*|Incendio|-|•|m|2)$')

def ambientes(pagina):
    """Nomes de ambientes (linhas de texto) com o centro de cada um, em pontos."""
    html = os.path.join(TMP, f'layout-{pagina}.html')
    if not os.path.exists(html):
        subprocess.run(['pdftotext', '-f', str(pagina), '-l', str(pagina), '-bbox-layout', PDF, html], check=True)
    s = open(html, encoding='utf-8').read()
    saida = []
    for a, b, c, d, corpo in re.findall(r'<line xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</line>', s, re.S):
        texto = ' '.join(re.findall(r'>([^<]+)</word>', corpo)).strip()
        if not texto or IGNORAR.match(texto) or re.search(r'\d+,\d+', texto) or len(texto) < 3 or len(texto) > 24:
            continue
        if not re.search(r'[A-Za-zÀ-ú]{2}', texto):
            continue
        # fragmentos de texto girado ("nd ib", "cê e") não são nomes de ambiente
        if re.fullmatch(r'[a-zà-ú]{1,4}( [a-zà-ú]{1,4})*', texto):
            continue
        # gabinetes com nome de pessoa: fica só o tipo de gabinete
        texto = re.split(r' [-‐] ', texto)[0] if texto.startswith('Gabinete') else texto
        saida.append(((float(a) + float(c)) / 2, (float(b) + float(d)) / 2, texto))
    return saida

def local_mais_proximo(px, py, nomes, limite=230):
    melhor, dist = 'Circulação', limite
    for x, y, t in nomes:
        dd = ((x - px) ** 2 + (y - py) ** 2) ** 0.5
        if dd < dist:
            melhor, dist = t, dd
    return melhor

dados = []
os.makedirs(OUT, exist_ok=True)
for i, (andar, pagina, caixa) in enumerate(PISOS, 1):
    img = render(pagina, caixa, f'crop-{i}')
    x0, y0, x1, y1 = caixa
    W, H = x1 - x0, y1 - y0
    dets = detectores(img)
    ext = []
    for a, b, c, d, w in palavras(pagina):
        if w in ('8A', 'CO2') and x0 <= a <= x1 and y0 <= b <= y1:
            ext.append((round(((a + c) / 2 - x0) / W, 4), round(((b + d) / 2 - y0) / H, 4), w))
    # imagem final: ~2600 px de largura, JPEG
    largura = 2600
    altura = round(img.height * largura / img.width)
    final = img.resize((largura, altura), Image.LANCZOS)
    arq = os.path.join(OUT, f'piso-{i}.jpg')
    final.save(arq, 'JPEG', quality=80, optimize=True, progressive=True)
    print(andar, 'detectores', len(dets), 'extintores', len(ext), 'img', final.size, os.path.getsize(arq) // 1024, 'KB')
    nomes = [n for n in ambientes(pagina) if x0 <= n[0] <= x1 and y0 <= n[1] <= y1]
    def com_local(x, y, *resto):
        return [x, y, *resto, local_mais_proximo(x0 + x * W, y0 + y * H, nomes)]
    dados.append({'andar': andar, 'imagem': f'/apresentacao/piso-{i}.jpg', 'largura': largura, 'altura': altura,
                  'detectores': [com_local(*p) for p in dets], 'extintores': [com_local(*p) for p in ext]})
    print('   ambientes:', sorted({n[2] for n in nomes})[:40])

json.dump(dados, open(JSON_OUT, 'w'), ensure_ascii=False)
