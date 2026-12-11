import os
from helpers import write_es_module, to_js

LAB_DIR = '/home/antigravity/chemlab_3d/src/data/lab'
DATA_DIR = '/home/antigravity/chemlab_3d/src/data'

def step(n, title, instr, st, mesh, vis, safe):
    return {
        'step': n,
        'title_kk': title,
        'instruction_kk': instr,
        'station_id': st,
        'target_mesh': mesh,
        'visual_state': vis,
        'safety_tip_kk': safe,
    }

GUIDED_EXPERIMENTS_3D = [
    {
        'id': 'exp_01_golden_rain',
        'title_kk': '«Алтын жаңбыр» — қорғасын(II) йодидінің қайта кристалдануы',
        'grade_level': '8–9 сынып',
        'duration_min': 20,
        'station_id': 'Station_Analytical',
        'objective_kk': 'Ерігіштіктің температураға тәуелділігін зерттеу және PbI₂ алтыбұрышты кристалдарын өсіру.',
        'equipment_list_kk': ['Конустық колба (250 мл)', 'Өлшеуіш цилиндр (50 мл)', 'Спиртшам / қыздырғыш тақта', 'Шыны таяқша', 'Қорғаныш қолғабы'],
        'reagents_used': ['Pb(NO3)2', 'KI', 'H2O', 'CH3COOH'],
        'equation': 'Pb(NO₃)₂ + 2KI → PbI₂↓ + 2KNO₃',
        'steps': [
            step(1, 'Ерітінділерді дайындау', 'Өлшеуіш цилиндрмен 25 мл 0.1 M Pb(NO₃)₂ ерітіндісін колбаға құйып, гидролизді басу үшін 2 тамшы CH₃COOH қосыңыз.',
                 'Station_Analytical', 'ErlenmeyerFlask_250ml', 'clear_liquid_fill_25ml', 'Қорғасын тұзы улы — міндетті түрде нитрил қолғап киіңіз.'),
            step(2, 'Калий йодидін қосу', 'Колбаға 25 мл 0.2 M KI ерітіндісін баяу құйып, ашық сары тұнбаның түзілуін бақылаңыз.',
                 'Station_Analytical', 'ReagentBottle_KI', 'bright_yellow_amorphous_ppt', 'Тамшыларды үстел бетіне шашыратпаңыз.'),
            step(3, 'Дистилденген сумен сұйылту', 'Тұнба үстіне 100 мл ыстық дистилденген су қосып, шыны таяқшамен араластырыңыз.',
                 'Station_Analytical', 'WashBottle_H2O', 'yellow_suspension_150ml', 'Шыны таяқшамен колба түбін қатты соқпаңыз.'),
            step(4, 'Тұнба толық ерігенше қыздыру', 'Колбаны Station_FlameBunsen қыздырғышына қойып, 80–85 °C дейін қыздырып мөлдір ерітінді алыңыз.',
                 'Station_FlameBunsen', 'BunsenBurner_Main', 'clear_hot_solution_85C', 'Ыстық колбаны тек термотөзімді ұстағышпен ұстаңыз.'),
            step(5, 'Баяу салқындату және кристалдану', 'Отты өшіріп, колбаны қозғамай бөлме температурасына дейін суытыңыз: алтын түсті қабыршақтар қалқып шығады!',
                 'Station_Analytical', 'ErlenmeyerFlask_250ml', 'golden_hexagonal_glitter_crystals', 'Қалдықты «Ауыр металдар (Pb)» контейнеріне жинаңыз.'),
        ],
        'conclusion_kk': 'PbI₂ ерігіштігі 20 °C-та 0.076 г/100 г болса, 85 °C-та 0.35 г/100 г-ға дейін өседі; баяу суытқанда мінсіз алтыбұрышты кристалдар түзіледі.',
    },
    {
        'id': 'exp_02_acid_base_titration',
        'title_kk': 'Натрий гидроксидінің дәл концентрациясын HCl стандартты ерітіндісімен титрлеу',
        'grade_level': '9–10 сынып',
        'duration_min': 25,
        'station_id': 'Station_Titration',
        'objective_kk': 'Көлемдік талдау (нейтралдау) әдісін меңгеру және C₁V₁ = C₂V₂ формуласымен белгісіз сілті молярлығын табу.',
        'equipment_list_kk': ['Бюретка (50 мл, 0.1 мл бөлік құны)', 'Мор пипеткасы (25.00 мл)', 'Конустық титрлеу колбасы', 'Ақ фарфор экран'],
        'reagents_used': ['NaOH', 'HCl', 'Phenolphthalein', 'H2O'],
        'equation': 'NaOH + HCl → NaCl + H₂O',
        'steps': [
            step(1, 'Бюретканы HCl титрантымен толтыру', 'Бюретканы 0.1000 M HCl ерітіндісімен шайып, шүмектегі ауа көпіршігін шығарып, менискті дәл 0.00 мл белгісіне қойыңыз.',
                 'Station_Titration', 'Burette_50ml', 'burette_meniscus_zero', 'Қышқылды құйғанда көз деңгейінен жоғары көтермей, құйғыш пайдаланыңыз.'),
            step(2, 'Аликвота алу', 'Мор пипеткасымен резеңке алмұрт көмегімен дәл 25.00 мл NaOH ерітіндісін конустық колбаға өлшеп құйыңыз.',
                 'Station_Titration', 'VolumetricPipette_25ml', 'flask_aliquot_25ml', 'Ерітіндіні ауызбен соруға ҚАТАҢ ТЫЙЫМ салынады!'),
            step(3, 'Индикатор қосу', 'Колбаға 2–3 тамшы фенолфталеин тамызыңыз — ерітінді ашық таңқурай түске боялады.',
                 'Station_Titration', 'Dropper_Phenolphthalein', 'magenta_alkaline_solution', 'Индикаторды артық қоспаңыз (3 тамшы жеткілікті).'),
            step(4, 'Эквиваленттік нүктеге дейін титрлеу', 'Колбаны айналдыра шайқап, бюреткадан HCl тамшылатып қосыңыз; бір тамшыдан таңқурай түс толық жойылғанда шүмекті жабыңыз.',
                 'Station_Titration', 'Burette_Stopcock', 'colorless_equivalence_endpoint', 'Бюретка көрсеткішін көзді мениск деңгейіне туралап оқыңыз.'),
            step(5, 'Параллель өлшеу және есептеу', 'Титрлеуді 3 рет қайталап (ΔV ≤ 0.10 мл), орташа көлем бойынша C(NaOH) = C(HCl)·V(HCl)/25.00 мәнін есептеңіз.',
                 'Station_Titration', 'AnalyticalNotebook_UI', 'titration_curve_complete', 'Бейтараптанған NaCl ерітіндісін қауіпсіз шайып тастаңыз.'),
        ],
        'conclusion_kk': 'Күшті қышқыл мен күшті негізді титрлеуде эквиваленттік нүкте pH = 7.00 құрайды, ал титрлеу секірісі (pH 4.3–9.7) фенолфталеинді де, метилоранжды да қолдануға мүмкіндік береді.',
    },
    {
        'id': 'exp_03_copper_nitric_fumehood',
        'title_kk': 'Тартпа шкафта мысты концентрлі азот қышқылында еріту («Түлкі құйрығы»)',
        'grade_level': '9–10 сынып',
        'duration_min': 15,
        'station_id': 'Station_FumeHood',
        'objective_kk': 'Азот қышқылының тотықтырғыш қасиетін және NO₂ газының сулы сілтіде жұтылуын зерттеу.',
        'equipment_list_kk': ['Тартпа шкаф (желдеткіші қосулы)', 'Вюрц колбасы', 'Газ өткізгіш түтік', 'NaOH жұтқыш склянкасы'],
        'reagents_used': ['Cu_turnings', 'HNO3', 'NaOH', 'Litmus'],
        'equation': 'Cu + 4HNO₃(конц.) → Cu(NO₃)₂ + 2NO₂↑ + 2H₂O',
        'steps': [
            step(1, 'Тартпа шкаф желдеткішін іске қосу', 'Қорғаныш әйнегін 15 см саңылау қалдыра төмен түсіріп, сору жүйесінің тартуын тексеріңіз.',
                 'Station_FumeHood', 'FumeHood_SashAndFan', 'airflow_active_05ms', 'NO₂ газы өте улы — тартпа шкафсыз бастауға болмайды!'),
            step(2, 'Жұтқыш ерітіндіні дайындау', 'Газ өткізгіш түтіктің ұшын NaOH + Лакмус құйылған қабылдағыш стақанға батырыңыз.',
                 'Station_FumeHood', 'ScrubberBeaker_NaOH', 'blue_litmus_scrubber', 'Түтік сұйықтыққа тым терең батпауын қадағалаңыз (кері сорудан сақтану).'),
            step(3, 'Мыс жоңқасына конц. HNO₃ қосу', 'Мыс жоңқасы бар колбаға тамшылатқыш воронкa арқылы 5 мл концентрлі HNO₃ құйыңыз.',
                 'Station_FumeHood', 'AdditionFunnel_HNO3', 'brown_no2_plume_and_teal_liquid', 'Азот қышқылы теріге тисе дереу 2% NaHCO₃ ерітіндісімен жуыңыз.'),
            step(4, 'Газдың сілтімен залалсыздануын бақылау', 'Қоңыр NO₂ газы NaOH ерітіндісінде диспропорцияланып (NaNO₂ + NaNO₃), көк лакмусты біртіндеп қызарта бастайды.',
                 'Station_FumeHood', 'ScrubberBeaker_NaOH', 'gas_absorbed_clear', 'Реакция толық тоқтағанша әйнекті ашпаңыз.'),
            step(5, 'Мыс(II) аквакешенін сұйылту', 'Колбадағы зүбәржат-жасыл ерітіндіні сумен сұйылтқанда таза көгілдір [Cu(H₂O)₆]²⁺ түсіне ауысуын тіркеңіз.',
                 'Station_FumeHood', 'ReactionFlask_Wurtz', 'sky_blue_cu_nitrate', 'Мыс нитратын ауыр металдар ыдысына төгіңіз.'),
        ],
        'conclusion_kk': 'Концентрлі HNO₃ сутектен кейінгі металдарды да тотықтырып, қоңыр NO₂ түзеді; ал NO₂ сілтімен 2NO₂ + 2NaOH → NaNO₂ + NaNO₃ + H₂O теңдеуімен толық ұсталады.',
    },
    {
        'id': 'exp_04_flame_spectroscopy',
        'title_kk': 'Жалынды фотометрия — сілтілік және сілтілік-жер катиондарын спектрлік тану',
        'grade_level': '8–10 сынып',
        'duration_min': 20,
        'station_id': 'Station_FlameBunsen',
        'objective_kk': 'Металл катиондарының атомдық эмиссия толқын ұзындықтары арқылы тұздарды экспрeсс-идентификациялау.',
        'equipment_list_kk': ['Бунзен жанарғысы', 'Нихром/платина ілмек сым', 'Сағат шынылары', 'Кобальт көк шыны сүзгісі'],
        'reagents_used': ['HCl', 'NaCl', 'KI', 'BaCl2', 'CuSO4'],
        'equation': 'M⁺(қозған, np¹) → M⁺(негізгі, ns¹) + hν (Na: 589.3 нм, K: 766.5 нм, Ba: 524 нм, Cu: 515 нм)',
        'steps': [
            step(1, 'Бунзен жанарғысының ауа реттегішін баптау', 'Ауа сақинасын ашып, түссіз-көгілдір тотықтырғыш жалын аймағын (T ≈ 1300 °C) орнатыңыз.',
                 'Station_FlameBunsen', 'Bunsen_AirCollar', 'roaring_blue_cone_flame', 'Шашты жинап, жеңді қайырып, жанғыш заттарды үстелден алыңыз.'),
            step(2, 'Нихром ілмекті HCl-да тазарту', 'Сым ілмекті концентрлі HCl ерітіндісіне малып, жалын түссіз қалғанша қыздырып тазартыңыз.',
                 'Station_FlameBunsen', 'NichromeLoop_Tool', 'clean_blue_flame', 'Ыстық сымды үстелге қоймай, керамикалық тіреуге қойыңыз.'),
            step(3, 'Натрий мен калий жалынын сынау', 'NaCl сынамасын жалынға енгізіп ашық сары (589.3 нм), соңынан тазартып KI сынамасынан кобальт шынысы арқылы күлгін (766.5 нм) сәулені көріңіз.',
                 'Station_FlameBunsen', 'FlameZone_OuterCone', 'sodium_yellow_potassium_violet', 'Калий сынауында натрий ізін сүзу үшін көк кобальт шынысын қолданыңыз.'),
            step(4, 'Барий және мыс эмиссиясын салыстыру', 'BaCl₂ тұзынан сарғыш-жасыл (524 нм), ал CuSO₄ ерітіндісінен қанық зүбәржат-жасыл (515 нм) жалынды тіркеңіз.',
                 'Station_FlameBunsen', 'FlameZone_OuterCone', 'emerald_green_flame', 'BaCl₂ буын жұтпау үшін желдеткішті қосулы ұстаңыз.'),
            step(5, 'Жанарғыны өшіру', 'Газ кранын толық жауып, құралдарды суытыңыз.',
                 'Station_FlameBunsen', 'GasTap_Valve', 'burner_off_safe', 'Газ шүмегінің толық жабылғанын екі рет тексеріңіз.'),
        ],
        'conclusion_kk': 'Әр элементтің валенттік электрондары қозған деңгейден негізгі деңгейге оралғанда тек өзіне тән кванттық толқын ұзындығын (ΔE = hc/λ) шығарады.',
    },
    {
        'id': 'exp_05_daniell_galvanic_cell',
        'title_kk': 'Якоби–Даниэль гальваникалық элементін құрастыру және Нернст теңдеуін тексеру',
        'grade_level': '10–11 сынып',
        'duration_min': 25,
        'station_id': 'Station_Electrochem',
        'objective_kk': 'Zn | ZnSO₄ || CuSO₄ | Cu элементінің ЭҚК-ін өлшеу және электролит концентрациясының кернеуге әсерін дәлелдеу.',
        'equipment_list_kk': ['Екі электрохимиялық стақан (100 мл)', 'Мырыш және мыс электродтары', 'KNO₃ агар-агар тұз көпірі', 'Цифрлық милливольтметр'],
        'reagents_used': ['Zn_granules', 'ZnSO4', 'Cu_turnings', 'CuSO4', 'H2O'],
        'equation': 'Zn⁰ + Cu²⁺ → Zn²⁺ + Cu⁰ (E°эл = +0.34 − (−0.76) = 1.10 В)',
        'steps': [
            step(1, 'Жартылай элементтерді толтыру', 'Сол жақ стақанға 50 мл 1.0 M ZnSO₄, оң жақ стақанға 50 мл 1.0 M CuSO₄ ерітіндісін құйыңыз.',
                 'Station_Electrochem', 'HalfCell_Beakers', 'two_half_cells_filled', 'Ерітінділерді бір-бірімен шатастырып араластырмаңыз.'),
            step(2, 'Электродтарды тазартып батыру', 'Егеуқұм қағазбен тазартылған Zn пластинкасын ZnSO₄-ке (анод −), ал Cu пластинкасын CuSO₄-ке (катод +) батырыңыз.',
                 'Station_Electrochem', 'Zn_Cu_Electrodes', 'electrodes_immersed', 'Қысқыштардың құрғақ болуын қадағалаңыз.'),
            step(3, 'Тұз көпірін орнату', 'Екі стақанды қаныққан KNO₃ гелі бар U-тәрізді тұз көпірімен жалғаңыз.',
                 'Station_Electrochem', 'SaltBridge_UTube', 'circuit_ionically_closed', 'Тұз көпірінде ауа көпіршігі болмауы тиіс.'),
            step(4, 'Стандартты ЭҚК өлшеу', 'Вольтметр сымдарын қосып, стандартты жағдайда E ≈ +1.100 В көрсеткішін жазып алыңыз.',
                 'Station_Electrochem', 'DigitalVoltmeter_3D', 'voltmeter_display_1_10V', 'Вольтметрді жоғары кедергілі режимде ұстаңыз.'),
            step(5, 'Нернст ығысуын тексеру', 'Анодтағы ZnSO₄ ерітіндісін H₂O-мен 10 есе сұйылтып (0.1 M), ЭҚК-тің ~1.130 В дейін өскенін дәлелдеңіз!',
                 'Station_Electrochem', 'DigitalVoltmeter_3D', 'voltmeter_display_1_13V', 'Тәжірибе соңында электродтарды дистилденген сумен шайып құрғатыңыз.'),
        ],
        'conclusion_kk': 'Нернст теңдеуі E = E° − (0.0592/2)·lg([Zn²⁺]/[Cu²⁺]) бойынша анод иондарын сұйылту немесе катод иондарын қоюлату ЭҚК мәнін арттырады.',
    },
    {
        'id': 'exp_06_qualitative_anion_detective',
        'title_kk': 'Белгісіз 4 сынауықтағы аниондарды (Cl⁻, I⁻, SO₄²⁻, CO₃²⁻) сапалық анықтау',
        'grade_level': '9 сынып',
        'duration_min': 20,
        'station_id': 'Station_Analytical',
        'objective_kk': 'Талдаудың жүйелік жоспарын құрып, BaCl₂, AgNO₃ және HCl көмегімен төрт натрий тұзын ажырату.',
        'equipment_list_kk': ['Сынауықтар штативі (4 нөмірленген сынауық)', 'Тамшылатқыш пипеткалар', 'Аналитикалық журнал'],
        'reagents_used': ['NaCl', 'KI', 'Na2SO4', 'Na2CO3', 'HCl', 'BaCl2', 'AgNO3'],
        'equation': 'CO₃²⁻+2H⁺→CO₂↑+H₂O; Ba²⁺+SO₄²⁻→BaSO₄↓; Ag⁺+Cl⁻→AgCl↓(ақ); Ag⁺+I⁻→AgI↓(сары)',
        'steps': [
            step(1, 'Сынамаларды бөліп құю', '№1–№4 белгісіз ерітінділерден таза сынауықтарға 2 мл-ден сынама құйып алыңыз.',
                 'Station_Analytical', 'TestTubeRack_4x', 'four_clear_unknowns', 'Әр сынауыққа жеке пипетка қолданыңыз.'),
            step(2, 'Карбонат-ионды HCl арқылы табу', 'Барлық сынауыққа HCl тамызыңыз: қайсысы қатты көпіршіп CO₂ бөлсе — сол Na₂CO₃!',
                 'Station_Analytical', 'Dropper_HCl', 'tube_effervescence_co2', 'Сынауық аузын өзіңізге қаратпаңыз.'),
            step(3, 'Сульфат-ионды BaCl₂ арқылы анықтау', 'Қалған 3 сынамаға қышқылдық ортада BaCl₂ тамызыңыз: сүттей ақ BaSO₄ тұнбасы Na₂SO₄ ерітіндісін көрсетеді.',
                 'Station_Analytical', 'Dropper_BaCl2', 'white_baso4_precipitate', 'BaCl₂ улы реагент — қолғаппен жұмыс істеңіз.'),
            step(4, 'Галогенидтерді AgNO₃ арқылы ажырату', 'Соңғы екі сынамаға AgNO₃ тамызыңыз: ақ ірімшік тәрізді тұнба — NaCl (AgCl↓), ал ашық сары тұнба — KI (AgI↓)!',
                 'Station_Analytical', 'Dropper_AgNO3', 'agcl_white_and_agi_yellow', 'Күміс тұнбаларын арнайы регенерация ыдысына жинаңыз.'),
            step(5, 'Қорытынды матрицаны толтыру', 'Әр сынауықтың нөмірі мен иондық теңдеуін электрондық хаттамаға енгізіңіз.',
                 'Station_Analytical', 'AnalyticalNotebook_UI', 'detective_matrix_solved', 'Жұмыс орнын ретке келтіріп қолды жуыңыз.'),
        ],
        'conclusion_kk': 'Алдымен HCl (карбонатты жою үшін), содан соң Ba²⁺ (сульфатқа), ең соңында Ag⁺ қолдану жалған оң тұнбалардың (Ag₂CO₃, Ag₂SO₄) алдын алады!',
    },
    {
        'id': 'exp_07_amphoteric_hydroxides',
        'title_kk': 'Алюминий мен мырыш гидроксидтерінің амфотерлілігі және оларды NH₃·H₂O арқылы ажырату',
        'grade_level': '9–11 сынып',
        'duration_min': 20,
        'station_id': 'Station_Analytical',
        'objective_kk': 'Al(OH)₃ пен Zn(OH)₂ тұнбаларының қышқылда да, сілтіде де еруін және аммиактағы айырмашылығын тәжірибеде дәлелдеу.',
        'equipment_list_kk': ['Сынауықтар штативі (6 сынауық)', 'Тамшылатқыштар', 'Шыны таяқша'],
        'reagents_used': ['AlCl3', 'ZnSO4', 'NaOH', 'HCl', 'NH4OH'],
        'equation': 'Al(OH)₃ + OH⁻ → [Al(OH)₄]⁻; Zn(OH)₂ + 4NH₃ → [Zn(NH₃)₄]²⁺ + 2OH⁻',
        'steps': [
            step(1, 'Амфотерлі тұнбаларды алу', 'Екі сынауыққа AlCl₃, екі сынауыққа ZnSO₄ құйып, әрқайсысына тамшылатып аз мөлшерде NaOH қосып ақ іркілдек тұнба алыңыз.',
                 'Station_Analytical', 'TestTubeRack_6x', 'white_gelatinous_precipitates', 'Сілтіні бірден көп құймаңыз, әйтпесе тұнба бірден еріп кетеді!'),
            step(2, 'Қышқылмен әрекеттесуін сынау', 'Бірінші жұп тұнбаларға HCl қосыңыз — Al(OH)₃ те, Zn(OH)₂ де негіз ретінде лезде еріп мөлдір ерітінді береді.',
                 'Station_Analytical', 'Dropper_HCl', 'precipitates_dissolved_acid', 'Қорғаныш көзілдірігін киіңіз.'),
            step(3, 'Артық күшті сілтімен еруін сынау', 'Екінші жұп тұнбаларға артық NaOH құйыңыз — екеуі де гидроксокешен ([Al(OH)₄]⁻ және [Zn(OH)₄]²⁻) түзіп ериді.',
                 'Station_Analytical', 'Dropper_NaOH', 'precipitates_dissolved_alkali', 'Күйдіргіш сілтіні теріге тигізбеңіз.'),
            step(4, 'Аммиак суымен талғампаз ажырату', 'Жаңа AlCl₃ және ZnSO₄ сынамаларына артық NH₃·H₂O құйыңыз: Zn(OH)₂ аммиакты кешен түзіп ериді, ал Al(OH)₃ ерімей тұнбада қалады!',
                 'Station_FumeHood', 'Dropper_NH4OH', 'aloh3_remains_zn_dissolves', 'Концентрлі аммиакпен тартпа шкаф жанында жұмыс істеңіз.'),
        ],
        'conclusion_kk': 'Al(OH)₃ пен Zn(OH)₂ екеуі де қышқыл-негіздік амфотерлі, бірақ тек d-элемент Zn²⁺ тұрақты аммиакты кешен [Zn(NH₃)₄]²⁺ түзеді.',
    },
    {
        'id': 'exp_08_kmno4_ph_redox_triad',
        'title_kk': 'Калий перманганатының тотықтырғыш өнімдеріне орта pH-ының әсері (Күлгін триада)',
        'grade_level': '10–11 сынып',
        'duration_min': 20,
        'station_id': 'Station_Analytical',
        'objective_kk': 'MnO₄⁻ ионының қышқылдық ортада түссіз Mn²⁺, бейтарапта қоңыр MnO₂↓, ал сілтілікте жасыл MnO₄²⁻ беретінін көрсету.',
        'equipment_list_kk': ['3 демонстрациялық сынауық', 'Тамшылатқыш пипеткалар', 'Ақ фондық экран'],
        'reagents_used': ['KMnO4', 'H2SO4', 'H2O', 'KOH', 'FeSO4', 'KI'],
        'equation': 'MnO₄⁻ → Mn²⁺ (H⁺, түссіз) | MnO₂↓ (H₂O, қоңыр) | MnO₄²⁻ (OH⁻, жасыл)',
        'steps': [
            step(1, 'Үш ортаны дайындау', 'Үш сынауыққа 3 мл-ден 0.02 M KMnO₄ құйып: №1-ге H₂SO₄, №2-ге H₂O, №3-ке концентрлі KOH қосыңыз.',
                 'Station_Analytical', 'TestTubeRack_3x', 'three_violet_permanganate_tubes', 'Концентрлі KOH және H₂SO₄-пен өте мұқият болыңыз.'),
            step(2, 'Қышқылдық ортада тотықсыздандыру (№1)', '№1 сынауыққа FeSO₄ қосыңыз — күлгін түс 5 электрондық ауысумен толық жойылады (Mn²⁺).',
                 'Station_Analytical', 'Tube_1_Acidic', 'colorless_mn2_solution', 'Тамшылатып араластырыңыз.'),
            step(3, 'Бейтарап ортада тотықсыздандыру (№2)', '№2 сынауыққа тотықсыздандырғыш тамызыңыз — 3 электрондық ауысумен қоңыр-қара MnO₂↓ үлпектері түседі.',
                 'Station_Analytical', 'Tube_2_Neutral', 'brown_mno2_precipitate', 'Сынауықты шайқап тұнба түсін бақылаңыз.'),
            step(4, 'Күшті сілтілік ортада манганат алу (№3)', '№3 сынауыққа сұйытылған KI тамызыңыз — 1 электрондық ауысумен ерітінді зүбәржат-жасыл K₂MnO₄ түсіне ауысады!',
                 'Station_Analytical', 'Tube_3_Alkaline', 'emerald_green_manganate', 'Сілті жеткілікті концентрлі болуы шарт.'),
        ],
        'conclusion_kk': 'Протондар оттек атомдарын H₂O түрінде байланыстыратындықтан, қышқылдық ортада KMnO₄ ең күшті тотықтырғыш (E° = +1.51 В), ал сілтілікте ең жұмсақ (E° = +0.56 В).',
    },
    {
        'id': 'exp_09_distillation_desalination',
        'title_kk': 'Либих тоңазытқышы арқылы боялған тұзды ерітіндіні айдау (Дистилляция)',
        'grade_level': '7–8 сынып',
        'duration_min': 25,
        'station_id': 'Station_Distillation',
        'objective_kk': 'Қайнау температураларының айырмашылығына негізделген гомогенді қоспаны (CuSO₄ + NaCl + H₂O) тазарту және дистиллят тазалығын AgNO₃-пен тексеру.',
        'equipment_list_kk': ['Вюрц айдау колбасы', 'Термометр (0–150 °C)', 'Сулы Либих тоңазытқышы', 'Аллонж және қабылдағыш колба', 'Қайнау тастары'],
        'reagents_used': ['CuSO4', 'NaCl', 'H2O', 'AgNO3'],
        'equation': 'H₂O(сұйық, ерітінді) —(373 K)→ H₂O(бу) —(салқындату)→ H₂O(дистиллят)',
        'steps': [
            step(1, 'Айдау қондырғысын жинау және қайнау тастарын салу', 'Айдау колбасына 80 мл көгілдір CuSO₄ + NaCl ерітіндісін құйып, бірқалыпты қайнау үшін 2–3 фарфор дәнін салыңыз.',
                 'Station_Distillation', 'DistillationFlask_Round', 'blue_brine_with_boiling_chips', 'Қайнау тастарын тек суық сұйықтыққа салу керек!'),
            step(2, 'Либих тоңазытқышына қарсы ағынмен су жіберу', 'Суық суды тоңазытқыштың ТӨМЕНГІ келте түтігінен кіргізіп, ЖОҒАРҒЫ түтігінен шығарыңыз (қарсы ағын принципі!).',
                 'Station_Distillation', 'LiebigCondenser_Jacket', 'countercurrent_cooling_active', 'Суды керісінше жіберсеңіз тоңазытқыш толық толмай, шыны шытынауы мүмкін.'),
            step(3, 'Қыздыру және 100 °C бу конденсациясы', 'Колбаны қыздырыңыз: термометр бу температурасы 100.0 °C екенін көрсетіп, қабылдағышқа мөлдір түссіз дистиллят тама бастайды.',
                 'Station_Distillation', 'Distillation_Thermometer', 'vapor_condensing_100C', 'Сұйықтықты колба түбі құрғағанша айдауға тыйым салынады (кемінде 15 мл қалдырыңыз).'),
            step(4, 'Дистилляттың химиялық тазалығын AgNO₃-пен тексеру', 'Алынған дистилляттан 2 мл алып AgNO₃ тамызыңыз — лайлану жоқ (Cl⁻ және Cu²⁺ иондарынан 100% тазартылды!).',
                 'Station_Analytical', 'DistillateReceiver_Flask', 'pure_distillate_verified', 'Алдымен қыздырғышты өшіріп, жүйе суыған соң ғана салқындатқыш суды тоқтатыңыз.'),
        ],
        'conclusion_kk': 'Ұшпайтын иондық тұздар (CuSO₄, NaCl) айдау колбасында (кубтық қалдықта) қалып, тек таза еріткіш H₂O буланып қайта конденсацияланады.',
    },
    {
        'id': 'exp_10_permanganatometry_redox_titration',
        'title_kk': 'Перманганатометрия — Fe²⁺ иондарының массалық үлесін индикаторсыз редокс-титрлеу',
        'grade_level': '10–11 сынып',
        'duration_min': 25,
        'station_id': 'Station_Titration',
        'objective_kk': 'Тотығу-тотықсыздану титрлеуін орындау және KMnO₄-тің өз түсі арқылы эквиваленттік нүктені тіркеу.',
        'equipment_list_kk': ['Шыны шүмекті бюретка (резеңкесіз!)', 'Пипетка (20.00 мл)', 'Конустық колба'],
        'reagents_used': ['KMnO4', 'FeSO4', 'H2SO4', 'H3PO4'],
        'equation': 'MnO₄⁻ + 5Fe²⁺ + 8H⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O',
        'steps': [
            step(1, 'Шыны шүмекті бюретканы KMnO₄-пен толтыру', '0.0200 M KMnO₄ ерітіндісін бюреткаға құйып, күңгірт ерітінді үшін менисктің ЖОҒАРҒЫ жиегі бойынша 0.00 мл белгілеңіз.',
                 'Station_Titration', 'Burette_GlassStopcock', 'permanganate_upper_meniscus', 'KMnO₄ резеңкені тотықтырады — тек шыны шүмекті бюретка қолданыңыз!'),
            step(2, 'Талданатын FeSO₄ сынамасын қышқылдау', 'Колбадағы 20.00 мл FeSO₄ ерітіндісіне 10 мл 1 M H₂SO₄ және 2 мл H₃PO₄ (сары Fe³⁺-ті түссіз [Fe(HPO₄)₂]⁻ кешеніне байлау үшін) қосыңыз.',
                 'Station_Titration', 'ErlenmeyerFlask_250ml', 'acidified_fe2_clear', 'Қышқыл жеткіліксіз болса қоңыр MnO₂ түзіліп нәтижені бұзады!'),
            step(3, 'Тұрақты ашық қызғылт реңкке дейін титрлеу', 'KMnO₄ тамшылатып қосыңыз; барлық Fe²⁺ таусылған сәтте артық 1 тамшы KMnO₄ ерітіндіні 30 с өшпейтін нәзік қызғылт түске бояйды.',
                 'Station_Titration', 'ErlenmeyerFlask_250ml', 'faint_pink_permanganate_endpoint', 'Тамшыларды асықпай шайқай отырып енгізіңіз.'),
            step(4, 'Стехиометриялық есептеу (5:1)', 'n(Fe²⁺) = 5 · C(KMnO₄) · V(KMnO₄) формуласы бойынша темір(II) массасын есептеңіз.',
                 'Station_Titration', 'AnalyticalNotebook_UI', 'redox_calculation_done', 'Бюретканы тәжірибеден соң дереу дистилденген сумен шайыңыз (MnO₂ қағы қалмауы үшін).'),
        ],
        'conclusion_kk': 'Перманганатометрия қосымша индикаторды қажет етпейді: 10⁻⁵ M KMnO₄ концентрациясының өзі көзге анық қызғылт түс береді.',
    },
    {
        'id': 'exp_11_oxygen_generation_catalysis',
        'title_kk': 'Сутек пероксидінің каталитикалық ыдырауы және оттек газын жинап сынау',
        'grade_level': '7–8 сынып',
        'duration_min': 15,
        'station_id': 'Station_FlameBunsen',
        'objective_kk': 'Гомогенді/гетерогенді катализ жылдамдығын зерттеу және суды ығыстыру әдісімен таза O₂ жинау.',
        'equipment_list_kk': ['Вюрц колбасы', 'Пневматикалық су ваннасы', 'Газ жинағыш цилиндр', 'Шырпы таяқшасы'],
        'reagents_used': ['H2O2', 'FeCl3', 'KMnO4', 'H2O'],
        'equation': '2H₂O₂ —(катализатор)→ 2H₂O + O₂↑',
        'steps': [
            step(1, 'Пневматикалық ваннада сулы цилиндр орнату', 'Цилиндрді суға толтырып, ауа кіргізбей сулы ваннаға төңкеріп орнатыңыз.',
                 'Station_FlameBunsen', 'PneumaticTrough_Cylinder', 'water_filled_inverted_cylinder', 'Газ шығатын түтік майысып бітеліп қалмауын тексеріңіз.'),
            step(2, 'Катализатор қосу', '15 мл H₂O₂ ерітіндісіне 2 мл FeCl₃ ерітіндісін қосып тығындаңыз — оттек көпіршіктері цилиндрдегі суды ығыстыра бастайды.',
                 'Station_FlameBunsen', 'ReactionFlask_H2O2', 'vigorous_o2_bubbling', 'Пероксидті теріге тигізбеңіз.'),
            step(3, 'Шала жанған шырпымен оттекті сынау', 'Толған цилиндрді су астында шыны пластинкамен жауып шығарып, ішіне шала жанған шырпы енгізіңіз — ол жарқырап лап етеді!',
                 'Station_FlameBunsen', 'GlowingSplint_Tool', 'splint_reignites_brightly', 'Жанып тұрған шырпыны цилиндр түбіне тастамаңыз.'),
        ],
        'conclusion_kk': 'Оттек суда аз еритін (20 °C-та 100 мл суда ~3.1 мл) және жануды қолдайтын газ; катализатор өзі жұмсалмай реакция жылдамдығын еселеп арттырады.',
    },
    {
        'id': 'exp_12_le_chatelier_equilibria',
        'title_kk': 'Ле Шателье принципі — Fe(SCN)₃, Cr₂O₇²⁻/CrO₄²⁻ және Co(H₂O)₆²⁺/CoCl₄²⁻ тепе-теңдіктерін басқару',
        'grade_level': '10 сынып',
        'duration_min': 20,
        'station_id': 'Station_Analytical',
        'objective_kk': 'Концентрация мен температураның химиялық тепе-теңдіктің ығысу бағытына әсерін түс өзгерісі арқылы дәлелдеу.',
        'equipment_list_kk': ['Сынауықтар штативі', 'Ыстық (80 °C) және мұзды (0 °C) су моншалары', 'Тамшылатқыштар'],
        'reagents_used': ['FeCl3', 'KSCN', 'K2Cr2O7', 'NaOH', 'H2SO4', 'CoCl2', 'HCl'],
        'equation': 'Fe³⁺+SCN⁻⇄[Fe(SCN)]²⁺; Cr₂O₇²⁻+2OH⁻⇄2CrO₄²⁻+H₂O; [Co(H₂O)₆]²⁺+4Cl⁻⇄[CoCl₄]²⁻+6H₂O (ΔH>0)',
        'steps': [
            step(1, 'Темір роданиді тепе-теңдігіне концентрация әсері', 'Сұйытылған ашық қызыл [Fe(SCN)]²⁺ ерітіндісін 3 сынауыққа бөліп: №1-ге FeCl₃, №2-ге KSCN қосыңыз — екеуі де қою қан-қызыл тартады!',
                 'Station_Analytical', 'EquilibriumRack_FeSCN', 'deep_blood_red_shift', 'Салыстыру үшін №3 сынауықты эталон ретінде қалдырыңыз.'),
            step(2, 'Хромат–дихромат рН қосқышы', 'Қызғылт-сары K₂Cr₂O₇ ерітіндісіне NaOH қосып лимон-сары CrO₄²⁻ алыңыз, үстіне қайта H₂SO₄ қосып бастапқы қызғылт-сары түсті қайтарыңыз!',
                 'Station_Analytical', 'ChromateSwitch_Tube', 'orange_to_yellow_reversible', 'Хром(VI) ерітіндісін қолғаппен ұстаңыз.'),
            step(3, 'Кобальт кешендеріне температура әсері', 'CoCl₂ + конц. HCl қоспасын ыстық су моншасына салсаңыз көк ([CoCl₄]²⁻, эндотермиялық бағыт), мұзды суға салсаңыз қызғылт ([Co(H₂O)₆]²⁺) болады!',
                 'Station_FlameBunsen', 'WaterBath_HotCold', 'thermochromic_pink_blue_cycle', 'Концентрлі HCl қосылған сынауықты тығындап барып су моншасына салыңыз.'),
        ],
        'conclusion_kk': 'Жүйеге сырттан әсер еткенде (C немесе T өзгергенде) тепе-теңдік сол әсерді әлсірететін бағытқа қарай өздігінен ығысады.',
    },
    {
        'id': 'exp_13_alkali_metals_reactivity_hood',
        'title_kk': 'ІА топ металдарының (Na және K) сумен белсенділігін тартпа шкафта салыстыру',
        'grade_level': '8–9 сынып',
        'duration_min': 15,
        'station_id': 'Station_FumeHood',
        'objective_kk': 'Топ бойынша жоғарыдан төмен қарай атом радиусы өскен сайын металдық тотықсыздандырғыш белсенділіктің артуын көрсету.',
        'equipment_list_kk': ['Екі кристалдағыш табақша', 'Қорғаныш поликарбонат қалқаны', 'Пинцет', 'Сүзгі қағаз', 'Скальпель'],
        'reagents_used': ['Na_metal', 'K_metal', 'H2O', 'Phenolphthalein'],
        'equation': '2M + 2H₂O → 2MOH + H₂↑ (Белсенділік: Li < Na < K < Rb < Cs)',
        'steps': [
            step(1, 'Фенолфталеин қосылған су ванналарын әзірлеу', 'Тартпа шкафтағы екі кең кристалдағышқа жартылай дистилденген су құйып, 4 тамшыдан фенолфталеин тамызыңыз.',
                 'Station_FumeHood', 'CrystallizingDishes_2x', 'clear_water_ready', 'Қорғаныш қалқанын міндетті түрде орнатыңыз.'),
            step(2, 'Натрий кесегін дайындау және суға салу', 'Пинцетпен бұршақтай ғана Na кесегін алып, керосинін сүзгі қағазбен құрғатып, металдық жылтырын кесіп көрсетіңіз де суға тастаңыз.',
                 'Station_FumeHood', 'Dish_1_Sodium', 'sodium_silver_sphere_magenta_trail', 'Металды жалаң қолмен ұстауға ҚАТАҢ ТЫЙЫМ салынады!'),
            step(3, 'Калийдің күлгін жалынмен әрекеттесуі', 'Екінші табақшаға күріш дәніндей K кесегін салыңыз — ол бірден күлгін жалынмен (766.5 нм) лап етіп жанып, Na-дан әлдеқайда жылдам ериді!',
                 'Station_FumeHood', 'Dish_2_Potassium', 'potassium_lilac_flame_burst', 'Қалған ұсақ металл қиқымдарын суға емес, этанолға салып жойыңыз!'),
        ],
        'conclusion_kk': 'Калийдің валенттік 4s¹ электроны ядродан алыс орналасқандықтан оңай үзіледі де, реакция жылуы сутекті лезде тұтатады.',
    },
    {
        'id': 'exp_14_electrochemical_corrosion_and_series',
        'title_kk': 'Металдардың Бекетов кернеу қатарын тұз ерітінділерінде тәжірибелік құру (Mg > Zn > Fe > Cu > Ag)',
        'grade_level': '9–10 сынып',
        'duration_min': 20,
        'station_id': 'Station_Electrochem',
        'objective_kk': 'Орынбасу реакцияларының матрицасы бойынша 5 металдың салыстырмалы тотықсыздандырғыш белсенділігін сатылап орналастыру.',
        'equipment_list_kk': ['24 ұяшықты микропланшет', 'Пинцет', 'Лупа (дендриттерді бақылау үшін)'],
        'reagents_used': ['Mg_ribbon', 'Zn_granules', 'Fe_filings', 'Cu_turnings', 'ZnSO4', 'FeSO4', 'CuSO4', 'AgNO3'],
        'equation': 'Mg → Zn → Fe → [H₂] → Cu → Ag (әр металл өзінен оң жақтағы катионды ығыстырады)',
        'steps': [
            step(1, 'Микропланшет ұяшықтарына тұз ерітінділерін құю', 'Төрт қатарға сәйкесінше ZnSO₄, FeSO₄, CuSO₄ және AgNO₃ ерітінділерін 2 мл-ден тамызыңыз.',
                 'Station_Electrochem', 'MicroWellPlate_24', 'wells_filled_color_coded', 'Тамшылатқыш ұштарын ұяшық ерітіндісіне тигізбеңіз.'),
            step(2, 'Металл үлгілерін салу', 'Бағандар бойынша тазартылған Mg, Zn, Fe және Cu кесектерін батырып, 5 минут бақылаңыз.',
                 'Station_Electrochem', 'MetalSamples_Set', 'displacement_reactions_running', 'Пинцетті әр металдан кейін сүртіп отырыңыз.'),
            step(3, 'Мыс пен күміс дендриттерін тіркеу', 'Mg барлық 4 тұздан, Zn үшеуінен (Fe, Cu, Ag), Fe екеуінен (Cu, Ag), ал Cu тек AgNO₃-тен («Диана ағашы») металды ығыстырғанын жазыңыз!',
                 'Station_Electrochem', 'MicroWellPlate_24', 'dendrites_copper_silver_formed', 'Ауыр металл шөгінділерін арнайы сүзгі арқылы жинаңыз.'),
        ],
        'conclusion_kk': 'Стандартты электродтық потенциалы неғұрлым теріс металл соғұрлым күшті тотықсыздандырғыш болады және потенциалы оңырақ металл катиондарын ығыстырады.',
    },
]

TITRATION_SYSTEMS = [
    {
        'id': 'tit_hcl_naoh',
        'title_kk': 'Күшті қышқыл (HCl) + Күшті негіз (NaOH)',
        'type': 'strong_acid_strong_base',
        'analyte_formula': 'HCl',
        'titrant_formula': 'NaOH',
        'stoich_ratio_titrant_to_analyte': 1,
        'pka_values': [],
        'pkb_values': [],
        'equivalence_ph_nominal': 7.00,
        'half_equivalence_ph_nominal': None,
        'indicator_kk': 'Фенолфталеин (pH 8.2–10.0) немесе Метилоранж (pH 3.1–4.4)',
        'indicator_type': 'phenolphthalein',
    },
    {
        'id': 'tit_ch3cooh_naoh',
        'title_kk': 'Әлсіз қышқыл (CH₃COOH, pKa = 4.76) + Күшті негіз (NaOH)',
        'type': 'weak_acid_strong_base',
        'analyte_formula': 'CH₃COOH',
        'titrant_formula': 'NaOH',
        'stoich_ratio_titrant_to_analyte': 1,
        'pka_values': [4.756],
        'pkb_values': [],
        'equivalence_ph_nominal': 8.72,
        'half_equivalence_ph_nominal': 4.76,
        'indicator_kk': 'Тек Фенолфталеин (pH 8.2–10.0; метилоранж жарамайды!)',
        'indicator_type': 'phenolphthalein',
    },
    {
        'id': 'tit_nh4oh_hcl',
        'title_kk': 'Әлсіз негіз (NH₃·H₂O, pKb = 4.75) + Күшті қышқыл (HCl)',
        'type': 'weak_base_strong_acid',
        'analyte_formula': 'NH₃·H₂O',
        'titrant_formula': 'HCl',
        'stoich_ratio_titrant_to_analyte': 1,
        'pka_values': [],
        'pkb_values': [4.75],
        'equivalence_ph_nominal': 5.28,
        'half_equivalence_ph_nominal': 9.25,
        'indicator_kk': 'Метилоранж (pH 3.1–4.4) немесе Метил қызылы (pH 4.4–6.2)',
        'indicator_type': 'methyl_orange',
    },
    {
        'id': 'tit_h2so4_naoh',
        'title_kk': 'Күшті екі негізді қышқыл (H₂SO₄) + Күшті негіз (NaOH)',
        'type': 'diprotic_strong_acid_strong_base',
        'analyte_formula': 'H₂SO₄',
        'titrant_formula': 'NaOH',
        'stoich_ratio_titrant_to_analyte': 2,
        'pka_values': [-3.0, 1.99],
        'pkb_values': [],
        'equivalence_ph_nominal': 7.00,
        'half_equivalence_ph_nominal': 1.99,
        'indicator_kk': 'Фенолфталеин немесе Бромтимол көгі (pH 6.0–7.6)',
        'indicator_type': 'phenolphthalein',
    },
    {
        'id': 'tit_na2co3_hcl',
        'title_kk': 'Натрий карбонаты (Na₂CO₃) + Тұз қышқылы (HCl, екі сатылы)',
        'type': 'carbonate_diprotic_base_strong_acid',
        'analyte_formula': 'Na₂CO₃',
        'titrant_formula': 'HCl',
        'stoich_ratio_titrant_to_analyte': 2,
        'pka_values': [6.35, 10.33],
        'pkb_values': [3.67, 7.65],
        'equivalence_ph_nominal': 3.85,
        'half_equivalence_ph_nominal': 10.33,
        'indicator_kk': '1-нүкте (pH 8.3): Фенолфталеин; 2-нүкте (pH 3.85): Метилоранж',
        'indicator_type': 'methyl_orange',
    },
    {
        'id': 'tit_h3po4_naoh',
        'title_kk': 'Ортофосфор қышқылы (H₃PO₄, полипротонды) + NaOH (1 және 2 саты)',
        'type': 'polyprotic_acid_strong_base',
        'analyte_formula': 'H₃PO₄',
        'titrant_formula': 'NaOH',
        'stoich_ratio_titrant_to_analyte': 2,
        'pka_values': [2.15, 7.20, 12.35],
        'pkb_values': [],
        'equivalence_ph_nominal': 9.77,
        'half_equivalence_ph_nominal': 7.20,
        'indicator_kk': '1-эквивалент (pH 4.68): Метилоранж; 2-эквивалент (pH 9.77): Тимолфталеин / Фенолфталеин',
        'indicator_type': 'phenolphthalein',
    },
    {
        'id': 'tit_naoh_hcl_reverse',
        'title_kk': 'Күшті негіз (NaOH) + Күшті қышқыл титранты (HCl)',
        'type': 'strong_base_strong_acid',
        'analyte_formula': 'NaOH',
        'titrant_formula': 'HCl',
        'stoich_ratio_titrant_to_analyte': 1,
        'pka_values': [],
        'pkb_values': [],
        'equivalence_ph_nominal': 7.00,
        'half_equivalence_ph_nominal': None,
        'indicator_kk': 'Фенолфталеин (таңқурай → түссіз) немесе Метилоранж (сары → қызғылт)',
        'indicator_type': 'phenolphthalein',
    },
    {
        'id': 'tit_feso4_kmno4_redox',
        'title_kk': 'Перманганатометрия (FeSO₄ + KMnO₄ қышқылдық ортада, потенциал/шартты pE шкаласы)',
        'type': 'redox_permanganatometry',
        'analyte_formula': 'FeSO₄ (H₂SO₄ ортасында)',
        'titrant_formula': 'KMnO₄',
        'stoich_ratio_titrant_to_analyte': 0.2,
        'pka_values': [],
        'pkb_values': [],
        'equivalence_ph_nominal': 13.86,
        'half_equivalence_ph_nominal': 7.71,
        'indicator_kk': 'Индикаторсыз — KMnO₄ артық тамшысының өзіндік нәзік қызғылт түсі (Eэквив = 1.39 В)',
        'indicator_type': 'permanganate_self',
    },
]

GALVANIC_CELLS_DB = [
    {
        'id': 'cell_daniell_zn_cu',
        'title_kk': 'Якоби–Даниэль элементі (Zn | Zn²⁺ || Cu²⁺ | Cu)',
        'scheme_iupac': '(-) Zn(қ) | ZnSO₄(сулы) || CuSO₄(сулы) | Cu(қ) (+)',
        'anode': {'metal': 'Zn', 'ion': 'Zn²⁺', 'half_reaction': 'Zn⁰ → Zn²⁺ + 2e⁻', 'e0_volts': -0.7618, 'stoich_ion': 1},
        'cathode': {'metal': 'Cu', 'ion': 'Cu²⁺', 'half_reaction': 'Cu²⁺ + 2e⁻ → Cu⁰', 'e0_volts': 0.3419, 'stoich_ion': 1},
        'electrons_transferred': 2,
        'e0_cell_volts': 1.1037,
        'salt_bridge_kk': 'KNO₃ немесе KCl (агар-агар гелінде)',
        'application_kk': 'Классикалық оқу-эталондық гальваникалық элемент, телеграф желілерінің алғашқы ток көзі.',
    },
    {
        'id': 'cell_cu_ag',
        'title_kk': 'Мыс–Күміс гальваникалық элементі (Cu | Cu²⁺ || Ag⁺ | Ag)',
        'scheme_iupac': '(-) Cu(қ) | Cu(NO₃)₂(сулы) || AgNO₃(сулы) | Ag(қ) (+)',
        'anode': {'metal': 'Cu', 'ion': 'Cu²⁺', 'half_reaction': 'Cu⁰ → Cu²⁺ + 2e⁻', 'e0_volts': 0.3419, 'stoich_ion': 1},
        'cathode': {'metal': 'Ag', 'ion': 'Ag⁺', 'half_reaction': '2Ag⁺ + 2e⁻ → 2Ag⁰', 'e0_volts': 0.7996, 'stoich_ion': 2},
        'electrons_transferred': 2,
        'e0_cell_volts': 0.4577,
        'salt_bridge_kk': 'KNO₃ (KCl қолдануға болмайды — AgCl↓ тұнбасы түседі!)',
        'application_kk': 'Нернст теңдеуіндегі стехиометриялық дәреже көрсеткішін ([Ag⁺]²) зерттеуге арналған элемент.',
    },
    {
        'id': 'cell_mg_cu',
        'title_kk': 'Жоғары вольтты Магний–Мыс элементі (Mg | Mg²⁺ || Cu²⁺ | Cu)',
        'scheme_iupac': '(-) Mg(қ) | MgSO₄(сулы) || CuSO₄(сулы) | Cu(қ) (+)',
        'anode': {'metal': 'Mg', 'ion': 'Mg²⁺', 'half_reaction': 'Mg⁰ → Mg²⁺ + 2e⁻', 'e0_volts': -2.372, 'stoich_ion': 1},
        'cathode': {'metal': 'Cu', 'ion': 'Cu²⁺', 'half_reaction': 'Cu²⁺ + 2e⁻ → Cu⁰', 'e0_volts': 0.3419, 'stoich_ion': 1},
        'electrons_transferred': 2,
        'e0_cell_volts': 2.7139,
        'salt_bridge_kk': 'Na₂SO₄ немесе KNO₃',
        'application_kk': 'Жарықдиодты (LED) тікелей жағуға жететін жоғары ЭҚК-ті резервтік сулы батарея моделі.',
    },
    {
        'id': 'cell_zn_ag',
        'title_kk': 'Мырыш–Күміс элементі (Zn | Zn²⁺ || Ag⁺ | Ag)',
        'scheme_iupac': '(-) Zn(қ) | Zn(NO₃)₂(сулы) || AgNO₃(сулы) | Ag(қ) (+)',
        'anode': {'metal': 'Zn', 'ion': 'Zn²⁺', 'half_reaction': 'Zn⁰ → Zn²⁺ + 2e⁻', 'e0_volts': -0.7618, 'stoich_ion': 1},
        'cathode': {'metal': 'Ag', 'ion': 'Ag⁺', 'half_reaction': '2Ag⁺ + 2e⁻ → 2Ag⁰', 'e0_volts': 0.7996, 'stoich_ion': 2},
        'electrons_transferred': 2,
        'e0_cell_volts': 1.5614,
        'salt_bridge_kk': 'KNO₃ тұз көпірі',
        'application_kk': 'Сағаттар мен аэроғарыш техникасындағы күміс-мырыш аккумуляторларының прототипі.',
    },
    {
        'id': 'cell_fe_cu',
        'title_kk': 'Темір–Мыс гальваникалық жұбы (Коррозия моделі)',
        'scheme_iupac': '(-) Fe(қ) | FeSO₄(сулы) || CuSO₄(сулы) | Cu(қ) (+)',
        'anode': {'metal': 'Fe', 'ion': 'Fe²⁺', 'half_reaction': 'Fe⁰ → Fe²⁺ + 2e⁻', 'e0_volts': -0.447, 'stoich_ion': 1},
        'cathode': {'metal': 'Cu', 'ion': 'Cu²⁺', 'half_reaction': 'Cu²⁺ + 2e⁻ → Cu⁰', 'e0_volts': 0.3419, 'stoich_ion': 1},
        'electrons_transferred': 2,
        'e0_cell_volts': 0.7889,
        'salt_bridge_kk': 'KCl немесе Na₂SO₄',
        'application_kk': 'Мыспен қапталған болаттың ылғалда тез жемірілуін (контактілі электрохимиялық коррозия) түсіндіреді.',
    },
    {
        'id': 'cell_zn_fe',
        'title_kk': 'Мырыш–Темір протекторлық жұбы (Гальванизацияланған болат)',
        'scheme_iupac': '(-) Zn(қ) | ZnSO₄(сулы) || FeSO₄(сулы) | Fe(қ) (+)',
        'anode': {'metal': 'Zn', 'ion': 'Zn²⁺', 'half_reaction': 'Zn⁰ → Zn²⁺ + 2e⁻', 'e0_volts': -0.7618, 'stoich_ion': 1},
        'cathode': {'metal': 'Fe', 'ion': 'Fe²⁺', 'half_reaction': 'Fe²⁺ + 2e⁻ → Fe⁰', 'e0_volts': -0.447, 'stoich_ion': 1},
        'electrons_transferred': 2,
        'e0_cell_volts': 0.3148,
        'salt_bridge_kk': 'KCl тұз көпірі',
        'application_kk': 'Мырыш анод ретінде өзі құрбан болып тотығып, болат құбырлар мен шатырларды тоттанудан қорғайды.',
    },
    {
        'id': 'cell_ni_cu',
        'title_kk': 'Никель–Мыс гальваникалық элементі (Ni | Ni²⁺ || Cu²⁺ | Cu)',
        'scheme_iupac': '(-) Ni(қ) | NiCl₂(сулы) || CuSO₄(сулы) | Cu(қ) (+)',
        'anode': {'metal': 'Ni', 'ion': 'Ni²⁺', 'half_reaction': 'Ni⁰ → Ni²⁺ + 2e⁻', 'e0_volts': -0.257, 'stoich_ion': 1},
        'cathode': {'metal': 'Cu', 'ion': 'Cu²⁺', 'half_reaction': 'Cu²⁺ + 2e⁻ → Cu⁰', 'e0_volts': 0.3419, 'stoich_ion': 1},
        'electrons_transferred': 2,
        'e0_cell_volts': 0.5989,
        'salt_bridge_kk': 'KCl тұз көпірі',
        'application_kk': 'Ауыспалы 3d-металдардың стандартты потенциалдар айырмасын өлшеуге арналған ұяшық.',
    },
    {
        'id': 'cell_zn_pb',
        'title_kk': 'Мырыш–Қорғасын элементі (Zn | Zn²⁺ || Pb²⁺ | Pb)',
        'scheme_iupac': '(-) Zn(қ) | Zn(NO₃)₂(сулы) || Pb(NO₃)₂(сулы) | Pb(қ) (+)',
        'anode': {'metal': 'Zn', 'ion': 'Zn²⁺', 'half_reaction': 'Zn⁰ → Zn²⁺ + 2e⁻', 'e0_volts': -0.7618, 'stoich_ion': 1},
        'cathode': {'metal': 'Pb', 'ion': 'Pb²⁺', 'half_reaction': 'Pb²⁺ + 2e⁻ → Pb⁰', 'e0_volts': -0.1262, 'stoich_ion': 1},
        'electrons_transferred': 2,
        'e0_cell_volts': 0.6356,
        'salt_bridge_kk': 'KNO₃ тұз көпірі (SO₄²⁻ және Cl⁻ қолданбаңыз — Pb тұнба береді!)',
        'application_kk': 'Тұз көпірі электролитін таңдаудың маңызын көрсететін классикалық аналитикалық жұп.',
    },
    {
        'id': 'cell_al_cu',
        'title_kk': 'Алюминий–Мыс элементі (Al | Al³⁺ || Cu²⁺ | Cu, 6 электрондық)',
        'scheme_iupac': '(-) Al(қ) | AlCl₃(сулы) || CuSO₄(сулы) | Cu(қ) (+)',
        'anode': {'metal': 'Al', 'ion': 'Al³⁺', 'half_reaction': '2Al⁰ → 2Al³⁺ + 6e⁻', 'e0_volts': -1.662, 'stoich_ion': 2},
        'cathode': {'metal': 'Cu', 'ion': 'Cu²⁺', 'half_reaction': '3Cu²⁺ + 6e⁻ → 3Cu⁰', 'e0_volts': 0.3419, 'stoich_ion': 3},
        'electrons_transferred': 6,
        'e0_cell_volts': 2.0039,
        'salt_bridge_kk': 'KCl немесе NH₄NO₃',
        'application_kk': 'Алюминий мен мыс сымдарын тікелей бұрап жалғауға тыйым салынуының электрохимиялық себебін көрсетеді.',
    },
    {
        'id': 'cell_zn_she_standard',
        'title_kk': 'Мырыш электроды және Стандартты сутек электроды (Zn | Zn²⁺ || H⁺ | H₂, Pt)',
        'scheme_iupac': '(-) Zn(қ) | ZnSO₄(1 M) || HCl(1 M) | H₂(1 атм), Pt (+)',
        'anode': {'metal': 'Zn', 'ion': 'Zn²⁺', 'half_reaction': 'Zn⁰ → Zn²⁺ + 2e⁻', 'e0_volts': -0.7618, 'stoich_ion': 1},
        'cathode': {'metal': 'Pt(H₂)', 'ion': 'H⁺', 'half_reaction': '2H⁺ + 2e⁻ → H₂↑', 'e0_volts': 0.0000, 'stoich_ion': 2},
        'electrons_transferred': 2,
        'e0_cell_volts': 0.7618,
        'salt_bridge_kk': 'KCl тұз көпірі',
        'application_kk': 'Кестедегі стандартты электродтық потенциалдарды (E° = 0.00 В салыстырмалы шкаласы) анықтаудың іргелі эталоны.',
    },
]

TITRATION_FUNCTIONS_JS = '''
function indicatorColorAtPh(indicatorType, ph) {
  if (indicatorType === 'permanganate_self') {
    if (ph < 13.5) return '#fef9c3';
    if (ph < 14.2) return '#f9a8d4';
    return '#9333ea';
  }
  if (indicatorType === 'methyl_orange') {
    if (ph <= 3.1) return '#ef4444';
    if (ph < 4.4) return '#fb923c';
    return '#eab308';
  }
  // phenolphthalein default
  if (ph < 8.2) return '#f8fafc';
  if (ph < 10.0) return '#f472b6';
  return '#db2777';
}

export function computeTitrationCurve(
  systemId,
  analyteMl = 25.0,
  analyteM = 0.1,
  titrantM = 0.1
) {
  const sys = TITRATION_SYSTEMS.find((s) => s.id === systemId) || TITRATION_SYSTEMS[0];
  const vA = Math.max(1.0, Number(analyteMl) || 25.0);
  const cA = Math.max(1e-4, Number(analyteM) || 0.1);
  const cT = Math.max(1e-4, Number(titrantM) || 0.1);
  const ratio = sys.stoich_ratio_titrant_to_analyte || 1;
  const eqVol = (vA * cA * ratio) / cT;
  const maxVol = Math.max(eqVol * 1.8, eqVol + 10.0);
  const stepCount = 72;

  // Build dense volume grid including sharp equivalence neighborhood
  const volSet = new Set();
  for (let i = 0; i <= stepCount; i++) {
    volSet.add(Number(((maxVol * i) / stepCount).toFixed(3)));
  }
  for (const delta of [-0.5, -0.2, -0.08, -0.02, 0.0, 0.02, 0.08, 0.2, 0.5]) {
    const vNear = eqVol + delta;
    if (vNear >= 0 && vNear <= maxVol) {
      volSet.add(Number(vNear.toFixed(3)));
    }
  }
  if (ratio === 2) {
    const halfStepEq = eqVol * 0.5;
    for (const delta of [-0.2, -0.05, 0.0, 0.05, 0.2]) {
      if (halfStepEq + delta >= 0) volSet.add(Number((halfStepEq + delta).toFixed(3)));
    }
  }
  const volumes = [...volSet].sort((a, b) => a - b);

  const kw = 1e-14;
  let eqPhCalc = sys.equivalence_ph_nominal;
  let halfEqPhCalc = sys.half_equivalence_ph_nominal;

  function calcPointPh(vT) {
    const totalV = vA + vT;
    const f = eqVol > 0 ? vT / eqVol : 0; // fraction of full neutralization (0 -> 1 -> >1)

    if (sys.type === 'strong_acid_strong_base' || sys.type === 'diprotic_strong_acid_strong_base') {
      const molesH0 = vA * cA * ratio;
      const molesOH = vT * cT;
      if (Math.abs(molesH0 - molesOH) < 1e-9) return 7.0;
      if (molesH0 > molesOH) {
        const h = (molesH0 - molesOH) / totalV;
        return Math.max(0.0, -Math.log10(h));
      }
      const oh = (molesOH - molesH0) / totalV;
      return Math.min(14.0, 14.0 + Math.log10(oh));
    }

    if (sys.type === 'strong_base_strong_acid') {
      const molesOH0 = vA * cA;
      const molesH = vT * cT;
      if (Math.abs(molesOH0 - molesH) < 1e-9) return 7.0;
      if (molesOH0 > molesH) {
        const oh = (molesOH0 - molesH) / totalV;
        return Math.min(14.0, 14.0 + Math.log10(oh));
      }
      const h = (molesH - molesOH0) / totalV;
      return Math.max(0.0, -Math.log10(h));
    }

    if (sys.type === 'weak_acid_strong_base') {
      const pka = sys.pka_values[0] || 4.756;
      const ka = Math.pow(10, -pka);
      const molesHA0 = vA * cA;
      const molesOH = vT * cT;
      if (vT <= 1e-7) {
        const h = (-ka + Math.sqrt(ka * ka + 4 * ka * cA)) / 2;
        return -Math.log10(h);
      }
      if (Math.abs(molesHA0 - molesOH) < 1e-7) {
        const cSalt = molesHA0 / totalV;
        const kb = kw / ka;
        const oh = Math.sqrt(kb * cSalt);
        return 14.0 + Math.log10(oh);
      }
      if (molesOH < molesHA0) {
        const ratioBuf = molesOH / (molesHA0 - molesOH);
        return pka + Math.log10(ratioBuf);
      }
      const oh = (molesOH - molesHA0) / totalV;
      return Math.min(14.0, 14.0 + Math.log10(oh));
    }

    if (sys.type === 'weak_base_strong_acid') {
      const pkb = sys.pkb_values[0] || 4.75;
      const kb = Math.pow(10, -pkb);
      const pkaConj = 14.0 - pkb;
      const molesB0 = vA * cA;
      const molesH = vT * cT;
      if (vT <= 1e-7) {
        const oh = (-kb + Math.sqrt(kb * kb + 4 * kb * cA)) / 2;
        return 14.0 + Math.log10(oh);
      }
      if (Math.abs(molesB0 - molesH) < 1e-7) {
        const cSalt = molesB0 / totalV;
        const kaConj = kw / kb;
        const h = Math.sqrt(kaConj * cSalt);
        return -Math.log10(h);
      }
      if (molesH < molesB0) {
        return pkaConj + Math.log10((molesB0 - molesH) / molesH);
      }
      const h = (molesH - molesB0) / totalV;
      return Math.max(0.0, -Math.log10(h));
    }

    if (sys.type === 'carbonate_diprotic_base_strong_acid') {
      const pka1 = 6.35;
      const pka2 = 10.33;
      const stepFrac = f * 2.0; // 0 -> 1 (HCO3-) -> 2 (H2CO3/CO2) -> >2
      if (stepFrac <= 0.001) {
        const kb1 = kw / Math.pow(10, -pka2);
        const oh = Math.sqrt(kb1 * cA);
        return 14.0 + Math.log10(oh);
      }
      if (stepFrac < 0.995) {
        return pka2 + Math.log10((1.0 - stepFrac) / stepFrac);
      }
      if (Math.abs(stepFrac - 1.0) <= 0.005) {
        return 0.5 * (pka1 + pka2);
      }
      if (stepFrac < 1.995) {
        const s2 = stepFrac - 1.0;
        return pka1 + Math.log10((1.0 - s2) / s2);
      }
      if (Math.abs(stepFrac - 2.0) <= 0.005) {
        const cH2CO3 = (vA * cA) / totalV;
        const h = Math.sqrt(Math.pow(10, -pka1) * cH2CO3);
        return -Math.log10(h);
      }
      const excessH = (vT * cT - 2 * vA * cA) / totalV;
      return Math.max(0.2, -Math.log10(excessH));
    }

    if (sys.type === 'polyprotic_acid_strong_base') {
      const [pka1, pka2, pka3] = sys.pka_values;
      const stepFrac = f * 2.0; // 0 -> 1 (H2PO4-) -> 2 (HPO4^2-) -> >2
      if (stepFrac <= 0.001) {
        const ka1 = Math.pow(10, -pka1);
        const h = (-ka1 + Math.sqrt(ka1 * ka1 + 4 * ka1 * cA)) / 2;
        return -Math.log10(h);
      }
      if (stepFrac < 0.995) {
        return pka1 + Math.log10(stepFrac / (1.0 - stepFrac));
      }
      if (Math.abs(stepFrac - 1.0) <= 0.005) {
        return 0.5 * (pka1 + pka2);
      }
      if (stepFrac < 1.995) {
        const s2 = stepFrac - 1.0;
        return pka2 + Math.log10(s2 / (1.0 - s2));
      }
      if (Math.abs(stepFrac - 2.0) <= 0.005) {
        return 0.5 * (pka2 + pka3);
      }
      const excessOH = (vT * cT - 2 * vA * cA) / totalV;
      return Math.min(13.6, 14.0 + Math.log10(Math.max(1e-5, excessOH)));
    }

    // Redox permanganatometry mapped onto 10*E(volts) scale (7.71 -> 13.86 -> 15.1)
    if (f <= 0.002) return 6.2;
    if (f < 0.998) {
      const eVolts = 0.771 + 0.05916 * Math.log10(f / (1.0 - f));
      return eVolts * 10.0;
    }
    if (Math.abs(f - 1.0) <= 0.002) {
      return ((0.771 + 5 * 1.51) / 6.0) * 10.0;
    }
    const excessRatio = Math.max(1e-4, f - 1.0);
    const eAfter = 1.51 + (0.05916 / 5.0) * Math.log10(excessRatio);
    return eAfter * 10.0;
  }

  eqPhCalc = Number(calcPointPh(eqVol).toFixed(2));
  if (halfEqPhCalc !== null) {
    halfEqPhCalc = Number(calcPointPh(eqVol * 0.5).toFixed(2));
  }

  const points = volumes.map((volMl) => {
    const phVal = Number(calcPointPh(volMl).toFixed(3));
    return {
      volMl,
      ph: phVal,
      color_hex: indicatorColorAtPh(sys.indicator_type, phVal),
    };
  });

  return {
    points,
    equivalenceVolMl: Number(eqVol.toFixed(2)),
    equivalencePh: eqPhCalc,
    halfEquivalencePh: halfEqPhCalc,
    indicator_kk: sys.indicator_kk,
  };
}

export function computeNernstPotential(
  cellId,
  concAnode = 1.0,
  concCathode = 1.0,
  tempK = 298.15
) {
  const cell = GALVANIC_CELLS_DB.find((c) => c.id === cellId) || GALVANIC_CELLS_DB[0];
  const R = 8.314462618;
  const F = 96485.33212;
  const cAn = Math.max(1e-8, Number(concAnode) || 1.0);
  const cCat = Math.max(1e-8, Number(concCathode) || 1.0);
  const T = Math.max(250.0, Math.min(400.0, Number(tempK) || 298.15));

  const n = cell.electrons_transferred;
  const vAn = cell.anode.stoich_ion || 1;
  const vCat = cell.cathode.stoich_ion || 1;

  const reactionQuotientQ = Math.pow(cAn, vAn) / Math.pow(cCat, vCat);
  const nernstShift = ((R * T) / (n * F)) * Math.log(reactionQuotientQ);
  const eCell = cell.e0_cell_volts - nernstShift;
  const deltaG_kj = (-n * F * eCell) / 1000.0;

  const eAnode = cell.anode.e0_volts + ((R * T) / (n * F)) * Math.log(Math.pow(cAn, vAn));
  const eCathode = cell.cathode.e0_volts + ((R * T) / (n * F)) * Math.log(Math.pow(cCat, vCat));

  return {
    cell_id: cell.id,
    title_kk: cell.title_kk,
    scheme_iupac: cell.scheme_iupac,
    e0_cell_volts: Number(cell.e0_cell_volts.toFixed(4)),
    e_cell_volts: Number(eCell.toFixed(4)),
    e_anode_volts: Number(eAnode.toFixed(4)),
    e_cathode_volts: Number(eCathode.toFixed(4)),
    reaction_quotient_q: Number(reactionQuotientQ.toExponential(4)),
    delta_g_kj: Number(deltaG_kj.toFixed(2)),
    is_spontaneous: eCell > 0,
    temp_k: T,
  };
}
'''

BARREL_REACTIONS_JS = '''// Barrel Export Module: Chemical Reactions Engine, Guided 3D Protocols, Titration & Electrochemistry
// QazChem 3D Platform — Scientifically Verified Laboratory Engine

export { LAB_REAGENTS } from './lab/reagentsCatalog.js';
export {
  CHEMICAL_REACTIONS_DB,
  resolveReagentMixture,
} from './lab/reactionMixtureEngine.js';
export { GUIDED_EXPERIMENTS_3D } from './lab/guidedExperiments3D.js';
export {
  TITRATION_SYSTEMS,
  computeTitrationCurve,
  GALVANIC_CELLS_DB,
  computeNernstPotential,
} from './lab/titrationAndElectrochem.js';
'''

if __name__ == '__main__':
    write_es_module(
        os.path.join(LAB_DIR, 'guidedExperiments3D.js'),
        '14 Complete Step-by-Step 3D Virtual Laboratory Protocols Mapped to 6 Lab Stations',
        {'GUIDED_EXPERIMENTS_3D': GUIDED_EXPERIMENTS_3D},
        inline_num_tuples=True,
    )

    tit_path = os.path.join(LAB_DIR, 'titrationAndElectrochem.js')
    tit_content = (
        '// Acid-Base & Redox Titration Curves (8 Systems) and Galvanic Cells Nernst Engine (10 Cells)\n\n'
        f'export const TITRATION_SYSTEMS = {to_js(TITRATION_SYSTEMS, 0, True)};\n\n'
        f'export const GALVANIC_CELLS_DB = {to_js(GALVANIC_CELLS_DB, 0, True)};\n'
        + TITRATION_FUNCTIONS_JS
    )
    with open(tit_path, 'w', encoding='utf-8') as f:
        f.write(tit_content)
    print(f'Wrote {tit_path} ({tit_content.count(chr(10))} lines)')

    barrel_path = os.path.join(DATA_DIR, 'reactionsAndLabEngineData.js')
    with open(barrel_path, 'w', encoding='utf-8') as f:
        f.write(BARREL_REACTIONS_JS)
    print(f'Wrote {barrel_path} ({BARREL_REACTIONS_JS.count(chr(10))} lines)')
