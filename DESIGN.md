# Vigora: sistema de design

Cinco valores que as telas seguem. Os tokens estão em `src/index.css`.

| Item | Valor |
| --- | --- |
| Tipografia | Uma família (Archivo). Escala `--t-xs` 12, `--t-sm` 14, `--t-md` 16, `--t-lg` 20, `--t-xl` 25, `--t-2xl` 31, `--t-3xl` 39. Texto corrido com altura de linha 1,45. Títulos em peso 700 e largura 112%. |
| Paleta | Branco `#ffffff` (fundo). Gradiente `#ff751f` → `#9d0000` (marca e ação principal). Neutros: grafite para texto, cinzas `--superficie` e `--linha` para superfícies e divisórias. Semântica de estado: vermelho `#9d0000` (crítico), laranja `#ff751f` (atenção), verde `--rota` (em dia). |
| Espaçamento | Unidade de 8 px, com meio passo de 4 px. Margem lateral das telas: 16 px. |
| Raios | 8 (campos), 16 (cartões e botões), 24 (folhas). |
| Ícones | Lucide, traço 1,8, 20 a 24 px. Alvo de toque mínimo de 44 px; ícone sem texto sempre com `aria-label`. |

## Cor e contraste

- O texto branco sobre o laranja `#ff751f` dá só 2,7:1. Por isso toda superfície com texto pequeno usa
  `--gradiente-acao` (o laranja começa fora da área visível). O `--gradiente` completo fica só em áreas
  grandes (splash, login, tutorial), onde o texto fica na parte mais escura.
- Nunca usar `--sinal` (laranja) como cor de texto sobre branco. Use `--sinal-escuro` (`#9d0000`, 10:1).
- Texto secundário: `--muted` (`#66635b`, 5,6:1 sobre branco).
