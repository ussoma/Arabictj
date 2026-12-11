# Арабия — омӯзиши забони арабӣ ба тоҷикӣ

Китобхонаи китобҳои салаф, луғати арабӣ-тоҷикӣ, тасрифи пурраи феълҳо, видеоҳои YouTube бо субтитр, флешкортҳо ва машқҳо.

**Суроға (пас аз фаъол кардани Pages):** https://ussoma.github.io/Arabictj/

## 1. Репозиторияро кушода (public) кунед
Settings → General → поён, «Danger Zone» → **Change visibility** → **Make public**.

## 2. GitHub Pages-ро фаъол кунед
Settings → **Pages** → Source: **Deploy from a branch** → Branch: **main**, папка: **/ (root)** → **Save**.
Пас аз 1–2 дақиқа сомона дар суроғаи боло кушода мешавад.

## 3. Worker барои AI ва субтитрҳо (Cloudflare, ройгон)
1. Дар https://dash.cloudflare.com ҳисоб созед.
2. **Workers & Pages → Create → Create Worker** → ном: `arabictj` → **Deploy**.
3. **Edit code** → ҳамаи кодро нест кунед ва мундариҷаи `worker/worker.js`-ро гузоред → **Deploy**.
4. **Settings → Variables and Secrets**:
   - `ANTHROPIC_API_KEY` (навъ: Secret) — калид аз https://console.anthropic.com
   - `ALLOWED_ORIGIN` = `https://ussoma.github.io`
5. Суроғаи Worker-ро (масалан `https://arabictj.ussoma.workers.dev`) дар файли `config.js` нависед.

Бе Worker ҳам китобҳо, луғат, феълҳо ва машқҳо кор мекунанд; танҳо AI ва субтитрҳои худкори YouTube намешаванд.

## Манбаъҳо
Матни китобҳо аз [OpenITI](https://github.com/OpenITI) (CC BY-NC-SA 4.0) гирифта шуда, ҳошияҳои муҳаққиқони муосир тоза шудаанд.
