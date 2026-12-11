/* ============================================================
   CipherLab — per-algorithm metadata and copy
   One entry per algorithm: identity, controls, theory.
   ============================================================ */
window.ALGOS = [
  {
    id: 'caesar',
    num: '01',
    name: 'Caesar Cipher',
    ar: 'شيفرة قيصر',
    era: '58 BC',
    type: { ar: 'استبدال أحادي', en: 'Monoalphabetic substitution' },
    status: 'broken',
    statusLabel: { ar: 'مكسورة', en: 'Broken' },
    keyspace: { ar: '25 مفتاح', en: '25 keys' },
    lede: {
      ar: 'كل حرف بيتزحزح عدد ثابت من الخطوات.',
      en: 'Every letter shifts by a fixed number of steps. The simplest cipher there is.'
    },
    tags: {
      ar: ['استبدال', 'مفتاح = رقم', 'منهجية يوليوس قيصر', 'مكسورة بالبحث الشامل'],
      en: ['Substitution', 'Key = one number', 'Julius Caesar era', 'Broken by brute force']
    },
    theory: {
      ar: [
        { h: 'الفكرة', p: 'استبدال أحادي (monoalphabetic): كل حرف ليه بديل ثابت في كل النص. المفتاح هو رقم الإزاحة k، فكل المفاتيح الممكنة 25 مفتاح بس (من غير 0).' },
        { h: 'الحساب', p: 'التشفير C = (P + k) mod 26، والفك P = (C − k) mod 26. الـ modulo هو اللي بيخلي الحروف تلف من آخر الأبجدية لأولها.' },
        { h: 'ليه بتتكسر', p: 'سببين: مساحة مفاتيح 25 مفتاح بس (البحث الشامل ثانية واحدة)، والتكرار الإحصائي مش بيتغير — E أكثر حرف في الإنجليزي، فأكتر حرف في النص المشفّر هو E بعد الإزاحة.' },
        { h: 'امتداد عربي', p: 'نفس الفكرة على 28 حرف عربي، بعد تطبيع الهمزات (أ إ آ → ا) والياء والألف المقصورة، عشان الأبجدية تبقى مغلقة تحت الإزاحة.' }
      ],
      en: [
        { h: 'The idea', p: 'A monoalphabetic substitution: every letter has one fixed replacement throughout the text. The key is the shift k, so there are only 25 usable keys.' },
        { h: 'The arithmetic', p: 'Encrypt C = (P + k) mod 26; decrypt P = (C − k) mod 26. The modulo is what wraps letters from the end of the alphabet back to the start.' },
        { h: 'Why it falls', p: 'Two reasons: only 25 keys, so brute force takes a second; and the letter distribution never changes, so the most common letter in the ciphertext is the shifted E.' },
        { h: 'Arabic extension', p: 'The same idea over 28 Arabic letters, after folding hamza forms (أ إ آ → ا) so the alphabet stays closed under shifting.' }
      ]
    },
    memorize: {
      ar: 'قيصر = إزاحة ثابتة لكل الحروف. مفتاحها رقم من 1 لـ 25، وبتتكسر بالبحث الشامل أو بتحليل التكرار لأن الإحصاء مش بيتغير.',
      en: 'Caesar is a fixed shift. The key is 1 to 25, and it falls to brute force or frequency analysis because the statistics never change.'
    },
    controls: 'caesar'
  },

  {
    id: 'playfair',
    num: '02',
    name: 'Playfair Cipher',
    ar: 'شيفرة بلايفير',
    era: '1854',
    type: { ar: 'استبدال ثنائي الحروف', en: 'Digraph substitution' },
    status: 'broken',
    statusLabel: { ar: 'قديمة', en: 'Legacy' },
    keyspace: { ar: '25! احتمال', en: '25! squares' },
    lede: {
      ar: 'بيشفّر حرفين مع بعض على مربع 5x5.',
      en: 'Two letters at a time on a 5x5 square, so single-letter frequencies disappear.'
    },
    tags: {
      ar: ['مربع 5×5', 'J = I', 'حشو X', 'بتخفي تكرار الحروف'],
      en: ['5×5 square', 'J = I', 'X filler', 'Hides letter frequencies']
    },
    theory: {
      ar: [
        { h: 'المربع 5×5', p: 'بنكتب حروف المفتاح من غير تكرار، وبعدين نكمل باقي الأبجدية. 25 حرف بس، عشان كده J مدموج مع I. المربع هو المفتاح الحقيقي.' },
        { h: 'القواعد الثلاثة', p: 'نفس الصف: كل حرف ياخد اللي على يمينه (ويلف). نفس العمود: اللي تحته (ويلف). مستطيل: كل حرف ياخد الزاوية المقابلة في نفس صفه.' },
        { h: 'تجهيز النص', p: 'الحرفين المتكررين في زوج بيتفصلوا بحشو X، والطول الفردي بيتكمل X. ده بيخلّي كل البلوكات أزواج صحيحة.' },
        { h: 'قوتها وضعفها', p: 'بتشفّر 600 زوج بدل 26 حرف، فتكرار الحروف المفردة بيتسطح ويفشل. لكن تكرار الأزواج لسه بيسرّب، والـ known plaintext بيكسرها — وده اللي حصل فعلاً في الحرب.' }
      ],
      en: [
        { h: 'The 5×5 square', p: 'Write the key letters without repeats, then the rest of the alphabet. Only 25 letters, so J merges into I. The square is the real key.' },
        { h: 'The three rules', p: 'Same row: each letter moves one to the right, wrapping. Same column: one down, wrapping. Otherwise rectangle: each letter takes the corner in its own row.' },
        { h: 'Preparing the text', p: 'Doubled letters inside a pair are split with an X, and an odd final letter is padded with X, so every block is a clean digraph.' },
        { h: 'Strength and weakness', p: 'It encrypts 600 digraphs instead of 26 letters, so single-letter frequency fails. But digraph frequencies still leak, and known plaintext breaks it — which is what happened in the field.' }
      ]
    },
    memorize: {
      ar: 'Playfair بتشفّر زوجين مع بعض على مربع 5×5، فبتخفي تكرار الحروف المفردة — لكن تكرار الأزواج والنص المعروف بيكسروها.',
      en: 'Playfair encrypts pairs on a 5×5 square, hiding single-letter frequencies — but digraph statistics and known plaintext break it.'
    },
    controls: 'playfair'
  },

  {
    id: 'hill',
    num: '03',
    name: 'Hill Cipher',
    ar: 'شيفرة هيل',
    era: '1929',
    type: { ar: 'جبر خطي (Polygraphic)', en: 'Linear algebra (polygraphic)' },
    status: 'broken',
    statusLabel: { ar: 'مكسورة', en: 'Broken' },
    keyspace: { ar: '26⁴ لمصفوفة 2×2', en: '26⁴ for a 2×2 key' },
    lede: {
      ar: 'حروف تتحول لأرقام وتتضرب في مصفوفة.',
      en: 'Letters become numbers and get multiplied by a matrix mod 26.'
    },
    tags: {
      ar: ['مصفوفة ومعكوسها', 'mod 26', 'Diffusion', 'بتتكسر بـ known plaintext'],
      en: ['Matrix and inverse', 'mod 26', 'Diffusion', 'Falls to known plaintext']
    },
    theory: {
      ar: [
        { h: 'المفتاح مصفوفة', p: 'مصفوفة 2×2 أو 3×3 من الأرقام. شرط واحد: لازم يكون ليها معكوس mod 26، يعني المحدد لازم يكون أولي مع 26 (مش يقبل القسمة على 2 ولا 13).' },
        { h: 'التشفير', p: 'بنقسم النص لبلوكات بحجم المصفوفة، كل بلوك vector من الأرقام، وبعدين C = K · P mod 26.' },
        { h: 'الفك', p: 'P = K⁻¹ · C. المعكوس بيتحسب من المحدد والمصفوفة المصاحبة (Adjugate): K⁻¹ = det⁻¹ · adj(K) mod 26.' },
        { h: 'القوة والضعف', p: 'بتوزّع أثر كل حرف على البلوك كله (diffusion حقيقي). لكنها خطية تماماً، فأي زوج known plaintext/ciphertext بيدي معادلات خطية تحلّها وتطلع المفتاح.' }
      ],
      en: [
        { h: 'The key is a matrix', p: 'A 2×2 or 3×3 matrix of numbers. One condition: it must have an inverse mod 26, meaning its determinant must be coprime with 26 (not divisible by 2 or 13).' },
        { h: 'Encryption', p: 'Split the text into blocks the size of the matrix, turn each block into a vector, then C = K · P mod 26.' },
        { h: 'Decryption', p: 'P = K⁻¹ · C, where K⁻¹ = det⁻¹ · adj(K) mod 26.' },
        { h: 'Strength and weakness', p: 'It spreads each letter across the whole block — real diffusion. But it is perfectly linear, so one known plaintext/ciphertext pair gives linear equations that solve for the key.' }
      ]
    },
    memorize: {
      ar: 'Hill بتضرب البلوك في مصفوفة mod 26. قوتها الـ diffusion، وضعفها إنها خطية فبتتكسر بزوج نص معروف.',
      en: 'Hill multiplies each block by a matrix mod 26. Diffusion is its strength; linearity is its weakness, and one known pair breaks it.'
    },
    controls: 'hill'
  },

  {
    id: 'des',
    num: '04',
    name: 'DES',
    ar: 'المعيار الأمريكي DES',
    era: '1977',
    type: { ar: 'بلوك 64 بت — Feistel', en: '64-bit block — Feistel' },
    status: 'broken',
    statusLabel: { ar: 'اتكسرت 1998', en: 'Broken 1998' },
    keyspace: { ar: '2⁵⁶', en: '2⁵⁶' },
    lede: {
      ar: 'شبكة Feistel بـ16 جولة.',
      en: 'Sixteen Feistel rounds on 64-bit blocks with a 56-bit key.'
    },
    tags: {
      ar: ['16 جولة', 'شبكة Feistel', '8 صناديق S', 'مفتاح 56 بت'],
      en: ['16 rounds', 'Feistel network', '8 S-boxes', '56-bit key']
    },
    theory: {
      ar: [
        { h: 'شبكة Feistel', p: 'البلوك 64 بت بيتقسم L و R. كل جولة: R الجديد = L XOR f(R, K)، وبعدين النصين يتبادلوا. الفك بنفس الدايرة بالظبط بس المفاتيح بالعكس — وده سر جمال التصميم.' },
        { h: 'المفاتيح الفرعية', p: 'المفتاح 64 بت، منه 8 بتات parity (مش سرية) فالباقي 56. PC-1 بيقسمهم C و D، كل جولة بيلفوا شمال 1 أو 2، و PC-2 بيطلع مفتاح فرعي 48 بت.' },
        { h: 'دالة f', p: 'توسيع R من 32 لـ 48 بت (E)، XOR مع المفتاح، 8 صناديق S بتحوّل كل 6 بت لـ 4 بت — ودي الجزء غير الخطي الوحيد في الخوارزمية — وبعدين تبديل P.' },
        { h: 'نقطة الضعف', p: 'المفتاح 56 بت = 2^56 ≈ 7.2×10^16 احتمال. مشروع Deep Crack كسرها في 56 ساعة سنة 1998، والنهارده أسرع من كده بكتير. عشان كده AES حلّت مكانها سنة 2001.' }
      ],
      en: [
        { h: 'The Feistel network', p: 'The 64-bit block splits into L and R. Each round: newR = L XOR f(R, K), then the halves swap. Decryption is the same circuit with the keys reversed — that is the elegance of the design.' },
        { h: 'The subkeys', p: 'The key is 64 bits, 8 of them parity (not secret), leaving 56. PC-1 splits them into C and D, each round rotates by 1 or 2, and PC-2 produces a 48-bit subkey.' },
        { h: 'The f function', p: 'Expand R from 32 to 48 bits (E), XOR the subkey, run eight S-boxes that map 6 bits to 4 — the only nonlinear part — then permute with P.' },
        { h: 'The weakness', p: 'A 56-bit key is 2^56 ≈ 7.2×10^16 possibilities. Deep Crack broke it in 56 hours in 1998, and hardware is far faster today, which is why AES replaced it in 2001.' }
      ]
    },
    memorize: {
      ar: 'DES = 16 جولة Feistel، بلوك 64 بت، مفتاح فعلي 56 بت. اتكسرت بالبحث الشامل سنة 1998، ومش عيب تصميمها بل طول مفتاحها.',
      en: 'DES is 16 Feistel rounds on a 64-bit block with an effective 56-bit key. Broken by exhaustive search in 1998 — a key-length problem, not a design failure.'
    },
    controls: 'des'
  },

  {
    id: 'rsa',
    num: '05',
    name: 'RSA',
    ar: 'خوارزمية RSA',
    era: '1977',
    type: { ar: 'تشفير غير متماثل', en: 'Asymmetric encryption' },
    status: 'secure',
    statusLabel: { ar: 'آمنة (2048+)', en: 'Secure (2048+)' },
    keyspace: { ar: 'تحليل n', en: 'Factoring n' },
    lede: {
      ar: 'مفتاحين: واحد علني وواحد سري.',
      en: 'Two keys, one public and one private, resting on how hard n is to factor.'
    },
    tags: {
      ar: ['مفتاح عام/خاص', 'نظرية أويلر', 'Factorization', 'بطيئة على البيانات'],
      en: ['Public/private keys', 'Euler theorem', 'Factorisation', 'Slow on bulk data']
    },
    theory: {
      ar: [
        { h: 'توليد المفتاح', p: 'نختار عددين أوليين كبيرين p و q، ونحسب n = p·q و φ(n) = (p−1)(q−1). نختار e أولي مع φ (65537 عادة)، و d = e⁻¹ mod φ. المفتاح العام (n, e) والخاص d.' },
        { h: 'التشفير والفك', p: 'C = m^e mod n، و m = C^d mod n. أي حد يقدر يشفّر بالمفتاح العام، لكن الفك محتاج d، و d محتاج p و q.' },
        { h: 'ليه ده شغال رياضياً', p: 'نظرية أويلر: m^φ(n) ≡ 1 (mod n). وبما إن e·d ≡ 1 (mod φ)، يبقى (m^e)^d = m^(1+kφ) ≡ m. الفك بيعتمد على معرفة φ، ومعرفة φ بتعتمد على تحليل n.' },
        { h: 'الأمان والتوقيع', p: 'أمان RSA = صعوبة تحليل n (2048 بت = 617 رقم). وفي الواقع بنستخدم OAEP padding ونشفّر بيه مفتاح AES بس (Hybrid)، ونستخدم نفس الرياضيات بالتوقيع: توقّع بالخاص وتتحقق بالعام.' }
      ],
      en: [
        { h: 'Key generation', p: 'Pick two large primes p and q, compute n = p·q and φ(n) = (p−1)(q−1). Choose e coprime with φ (usually 65537), and d = e⁻¹ mod φ. Public key is (n, e); private key is d.' },
        { h: 'Encrypt and decrypt', p: 'C = m^e mod n and m = C^d mod n. Anyone can encrypt with the public key, but decryption needs d, and d needs p and q.' },
        { h: 'Why the maths holds', p: "Euler's theorem: m^φ(n) ≡ 1 (mod n). Since e·d ≡ 1 (mod φ), we get (m^e)^d = m^(1+kφ) ≡ m. Decryption needs φ, and φ needs the factorisation of n." },
        { h: 'Security and signatures', p: 'RSA security is exactly the difficulty of factoring n (2048 bits is 617 digits). Real systems use OAEP padding and use RSA only to wrap an AES key, and the same maths signs: sign with the private key, verify with the public one.' }
      ]
    },
    memorize: {
      ar: 'RSA: n = p·q، و d = e⁻¹ mod φ(n). التشفير m^e، والفك C^d. أمانه كله واقف على إن تحليل n صعب.',
      en: 'RSA: n = p·q and d = e⁻¹ mod φ(n). Encrypt m^e, decrypt C^d. All its security is the difficulty of factoring n.'
    },
    controls: 'rsa'
  },

  {
    id: 'aes',
    num: '06',
    name: 'AES',
    ar: 'المعيار AES',
    era: '2001',
    type: { ar: 'بلوك 128 بت — SPN', en: '128-bit block — SPN' },
    status: 'secure',
    statusLabel: { ar: 'آمنة', en: 'Secure' },
    keyspace: { ar: '2¹²⁸ / 2²⁵⁶', en: '2¹²⁸ / 2²⁵⁶' },
    lede: {
      ar: 'بلوك 128 بت و10 جولات.',
      en: '128-bit blocks, four steps per round, ten rounds for a 128-bit key.'
    },
    tags: {
      ar: ['10/12/14 جولة', 'مصفوفة الحالة 4×4', 'S-box غير خطي', 'المعيار الحالي'],
      en: ['10/12/14 rounds', '4×4 state matrix', 'Nonlinear S-box', 'Current standard']
    },
    theory: {
      ar: [
        { h: 'مصفوفة الحالة', p: 'البلوك 16 بايت بيدخل في مصفوفة 4×4 اسمها State. كل العمليات بتتعمل على المصفوفة دي، وده اللي بيخلي العرض البصري واضح.' },
        { h: 'الخطوات الأربعة', p: 'SubBytes: استبدال غير خطي بـ S-box. ShiftRows: لف الصفوف عشان الأعمدة تتخلط. MixColumns: خلط رياضي داخل كل عمود في GF(2⁸). AddRoundKey: XOR مع مفتاح الجولة.' },
        { h: 'عدد الجولات', p: '10 جولات لمفتاح 128، و12 لـ 192، و14 لـ 256. الجولة الأخيرة من غير MixColumns. المفتاح بيتوسّع لـ (Nr+1) مفتاح جولة.' },
        { h: 'ليه صعب يتكسر', p: 'مفيش هجوم عملي أفضل من البحث الشامل لحد اليوم. 2^128 رقم فلكي، و AES-256 بيصمد حتى ضد الحوسبة الكمية (بمفتاحه الأكبر، مع Grover اللي بيصفّر النص).' }
      ],
      en: [
        { h: 'The state matrix', p: 'The 16-byte block becomes a 4×4 matrix called the state. All operations happen on that matrix, which is what makes the visual trace readable.' },
        { h: 'The four steps', p: 'SubBytes: a nonlinear S-box substitution. ShiftRows: rotate rows so columns mix. MixColumns: algebraic mixing inside each column over GF(2⁸). AddRoundKey: XOR the round key.' },
        { h: 'How many rounds', p: '10 for a 128-bit key, 12 for 192, 14 for 256. The last round skips MixColumns. The key expands into Nr+1 round keys.' },
        { h: 'Why it resists attack', p: 'No practical attack beats exhaustive search today. 2^128 is astronomical, and AES-256 is considered safe even against quantum search (Grover halves the effective strength).' }
      ]
    },
    memorize: {
      ar: 'AES: بلوك 128 بت في مصفوفة 4×4، وكل جولة 4 خطوات: SubBytes و ShiftRows و MixColumns و AddRoundKey. 10 جولات لمفتاح 128.',
      en: 'AES: a 128-bit block as a 4×4 matrix, four steps per round — SubBytes, ShiftRows, MixColumns, AddRoundKey — and 10 rounds for a 128-bit key.'
    },
    controls: 'aes'
  },

  {
    id: 'hash',
    num: '07',
    name: 'SHA-256',
    ar: 'الهاش SHA-256',
    era: '2001',
    type: { ar: 'دالة بصمة', en: 'Hash function' },
    status: 'secure',
    statusLabel: { ar: 'آمنة', en: 'Secure' },
    keyspace: { ar: 'مفيش مفتاح', en: 'No key' },
    lede: {
      ar: 'أي نص يطلع بصمة 256 بت.',
      en: 'One-way: any input becomes a fixed 256-bit fingerprint.'
    },
    tags: {
      ar: ['256 بت', 'اتجاه واحد', 'Avalanche', 'مفيش مفتاح'],
      en: ['256 bits', 'One-way', 'Avalanche', 'No key']
    },
    theory: {
      ar: [
        { h: 'الخصائص', p: 'أي مدخل بيطلع بصمة 256 بت ثابتة الطول. حتمية (نفس المدخل = نفس البصمة)، سريعة، ومقاومة: مينفعش ترجع الأصل، ومينفعش تلاقي مدخلين بنفس البصمة.' },
        { h: 'إزاي SHA-256 بيشتغل', p: 'الرسالة بتتحشى لبلوكات 512 بت (بايت 0x80 + أصفار + الطول). كل بلوك بيتقسّم لـ 64 كلمة، و 64 جولة بتحدّث 8 متغيرات (a..h) بدوال دوران و Majority/Choose.' },
        { h: 'الـ Avalanche', p: 'تغيير بت واحد بيغيّر حوالي 128 بت من الـ 256 في البصمة. ده بيمنع أي توقع، وبيخلي أي تعديل على الملف يبان فوراً.' },
        { h: 'في الواقع', p: 'كلمات السر بتتخزن كـ hash + salt (وكمان bcrypt/Argon2 عشان البطء)، والتوقيع الرقمي بيبصم الرسالة مش بيشفّرها، و Git بيستخدم SHA-1/SHA-256 لتعريف كل commit.' }
      ],
      en: [
        { h: 'The properties', p: 'Any input gives a fixed 256-bit digest. Deterministic (same input, same digest), fast, and resistant: you cannot recover the input, and you cannot find two inputs with the same digest.' },
        { h: 'How SHA-256 works', p: 'The message is padded into 512-bit blocks (0x80, zeros, then the length). Each block becomes 64 words, and 64 rounds update eight variables (a..h) with rotations and Majority/Choose.' },
        { h: 'Avalanche', p: 'Flipping one bit changes about 128 of the 256 output bits. That prevents prediction and makes any file edit show up instantly.' },
        { h: 'In the real world', p: 'Passwords are stored as hash + salt (plus bcrypt/Argon2 for slowness), digital signatures hash the message rather than encrypting it, and Git identifies commits by hash.' }
      ]
    },
    memorize: {
      ar: 'الهاش اتجاه واحد ومفيش فيه مفتاح. SHA-256 بيطلع 256 بت، وتغيير بت واحد بيغيّر نص البصمة.',
      en: 'Hashing is one-way with no key. SHA-256 produces 256 bits, and one flipped input bit changes half the digest.'
    },
    controls: 'hash'
  }
];
