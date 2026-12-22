# CaptionCraft Backend on Netlify — No Card Needed (v2)
By Haram Fatima. Render card mangta hai, is liye backend Netlify Functions par hai.

## v2 mein kya theek kiya
- Files zip ke root par hain — koi extra folder nahi. `netlify.toml` GitHub repository ke root mein hona chahiye, kisi folder ke andar nahi, warna Netlify usay nahi dhoondhega.
- Size limit saaf kar di: Netlify free function aik request mein lagbhag 4.5 MB se bari file nahi leta, chahe Groq 25 MB leta ho. Is liye pehla test **4 MB se chhoti** video/audio se karo.
- Bari videos ke liye asal hal frontend se sirf audio bhejna hai (video nahi) — woh CaptionCraft ka agla update hai, publish se pehle.

## Deploy steps (free, bina card)
1. Zip unzip karo. GitHub par nayi repository `captioncraft-api` banao.
2. Unzip ki hui **saari cheezein** upload karo: `netlify` folder, `public` folder, `netlify.toml`, `README.md`.
   Check: repository kholne par `netlify.toml` foran nazar aye, kisi folder ke andar na ho.
3. Netlify dashboard > Add new site > Import an existing project > GitHub > `captioncraft-api` > Deploy.
4. Site ban jaye to: Site configuration > Environment variables:
   - `GROQ_API_KEY` = tumhari **nayi** Groq key (purani chat wali delete kar ke banayi hui; key sirf yahan, chat/code mein kabhi nahi)
   - `ALLOWED_ORIGINS` = `*` (baad mein apni site ka URL)
5. Deploys > Trigger deploy > Deploy site (taake key apply ho jaye).
6. Apni site ka URL kholo, akhir mein `/health` lagao — `groqConfigured: true` ana chahiye.
7. CaptionCraft Pro > Settings > Backend API URL mein Netlify site ka URL dalo, Test connection dabao.
8. Pehla auto-caption test 4 MB se chhoti, saaf awaaz wali video se karo.

## Notes
- Updates: GitHub par sirf badli hui file commit karo, Netlify khud live kar dega. Saari files dobara upload nahi karni.
- Free plan ki monthly limits shuruaat ke liye kaafi hain; traffic barhne par paid plan ya alag server.
