/* Lucas Erick | Portfólio — traduções
   O HTML é escrito em português. Este arquivo troca os textos marcados com
   data-i18n (conteúdo) e data-i18n-attr (atributos, ex.: "alt:chave") para
   o idioma escolhido no <head> (idioma do aparelho) ou no seletor do menu.
   Para adicionar um idioma: inclua-o em LANGS, em T e na lista `langs` do
   script do <head> e no seletor (#lang-menu) do index.html. */
(function () {
    'use strict';

    const root = document.documentElement;

    const LANGS = {
        pt: { name: 'Português', locale: 'pt-BR' },
        en: { name: 'English', locale: 'en' },
        es: { name: 'Español', locale: 'es' },
        fr: { name: 'Français', locale: 'fr' },
        de: { name: 'Deutsch', locale: 'de' },
        it: { name: 'Italiano', locale: 'it' }
    };

    /* Em "pt" ficam só os textos que não estão no HTML (usados pelo JS);
       o restante do português é lido direto da página. */
    const T = {
        pt: {
            'meta.title': 'Lucas Erick | Portfólio',
            'meta.description': 'Portfólio de Lucas Erick, estudante de Engenharia de Software na PUC Minas. Desenvolvedor focado em C#, Java e .NET.',
            'lang.label': 'Idioma',
            'menu.open': 'Abrir menu',
            'menu.close': 'Fechar menu',
            'typing': ['Engenharia de Software', 'Desenvolvimento FullStack', 'Análise de Dados'],
            'copy.label': 'Copiar',
            'copy.done': 'Copiado',
            'copy.manual': 'Copie manualmente',
            'copy.statusOk': 'E-mail copiado',
            'copy.statusFail': 'Não foi possível copiar. Selecione o e-mail e copie manualmente.'
        },

        en: {
            'meta.title': 'Lucas Erick | Portfolio',
            'meta.description': 'Portfolio of Lucas Erick, Software Engineering student at PUC Minas. Developer focused on C#, Java and .NET.',
            'lang.label': 'Language',
            'menu.open': 'Open menu',
            'menu.close': 'Close menu',
            'typing': ['Software Engineering', 'Full-Stack Development', 'Data Analysis'],
            'copy.label': 'Copy',
            'copy.done': 'Copied',
            'copy.manual': 'Copy manually',
            'copy.statusOk': 'Email copied',
            'copy.statusFail': 'Couldn’t copy. Select the email and copy it manually.',

            'skip': 'Skip to content',
            'nav.home': 'Lucas Erick, back to top',
            'nav.sections': 'Sections',
            'nav.about': 'About me',
            'nav.experience': 'Experience',
            'nav.education': 'Education',
            'nav.skills': 'Skills',
            'nav.myProjects': 'My Projects',
            'nav.projects': 'Projects',
            'nav.contact': 'Contact',

            'hero.hello': 'Hi, I’m',
            'hero.typingSr': 'Software Engineering, Full-Stack Development, Data Analysis',
            'hero.lead': 'Software Engineering student at <b>PUC Minas</b>. Developer focused on robust solutions with <b>C#</b>, <b>Java</b> and <b>.NET</b>, bringing together technology and process efficiency.',
            'hero.cta': 'View my journey',
            'hero.connect': 'Connect',
            'hero.nowLabel': 'Now',
            'hero.now': 'IT Intern at <b>Usiminas</b>, automating HR processes with Python',
            'run.aria': 'Profile summary',
            'run.file': 'Profile.java',
            'run.done': 'done',
            'run.profile': 'Profile',
            'run.education': 'Education',
            'run.educationValue': 'Software Engineering, PUC Minas',
            'run.stackValue': 'C#, Java and .NET',
            'run.focus': 'Current focus',
            'run.focusValue': 'Process automation scripts',
            'run.base': 'Based in',
            'run.baseValue': 'Belo Horizonte, Brazil',
            'run.result': 'Open to new opportunities',

            'about.title': 'About me',
            'about.caption': 'Software Engineering Student',
            'about.subtitle': 'Professional profile',
            'about.p1': '<strong>Software Engineering</strong> student at <strong>PUC Minas</strong>. I’m a developer focused on building robust solutions with <strong class="hl">C#</strong>, <strong class="hl">Java</strong> and <strong class="hl">.NET</strong>, combining technical rigor with process efficiency.',
            'about.p2': 'With experience in the technology and mining sectors, I have a solid foundation in programming and agile methodologies. I aim to use my technical knowledge to drive innovation, solve complex challenges and make a positive impact on organizations, always focused on continuous learning.',
            'about.location': 'Location',
            'about.locationValue': 'Belo Horizonte, MG, Brazil',
            'about.international': 'International experience',
            'about.trip1': '<b>Florida, United States</b> Cultural immersion practicing English.',
            'about.trip2': '<b>Barcelona &amp; Madrid, Spain</b> Cultural immersion practicing Spanish.',
            'about.trip3': '<b>Paris, France</b> Cultural immersion practicing English and French.',
            'about.interests': 'Interests',
            'about.interestsValue': 'Full-Stack Development, Artificial Intelligence and Data Analysis.',

            'exp.title': 'Professional experience',
            'exp.itIntern': 'IT Intern',
            'exp.1.date': 'Oct 2026 – Present',
            'exp.1.n1': '<b>Process Automation:</b> Automating Human Resources routines.',
            'exp.1.n2': '<b>Python Development:</b> Writing scripts that run these automations.',
            'exp.1.n3': '<b>Data Analysis:</b> Analyzing HR department data.',
            'exp.2.date': 'Mar 2026 – Jul 2026',
            'exp.2.role': 'Software Development Intern',
            'exp.2.n1': '<b>Interface:</b> Restructured the interface of the TOTVS RM system used by the company.',
            'exp.2.n2': '<b>Development:</b> Programmed functions in TypeScript.',
            'exp.2.n3': '<b>Data Management:</b> Managed TOTVS RM data with MySQL.',
            'exp.3.date': 'Apr 2025 – Mar 2026',
            'exp.3.role': 'Engineering Intern',
            'exp.3.n1': '<b>Low-Code Development:</b> Built a Power Apps application for sample tracking.',
            'exp.3.n2': '<b>Process Optimization:</b> Cut delivery time by 30% and improved the workflow.',
            'exp.3.n3': '<b>Data Management:</b> Analyzed, updated and ensured the integrity of technical databases.',
            'exp.4.date': 'Feb 2023 – Feb 2024',
            'exp.4.n1': '<b>Support &amp; Infrastructure:</b> Maintained workstations via SCCM on Windows 10/11.',
            'exp.4.n2': '<b>Access Management:</b> Administered users in Active Directory.',
            'exp.4.n3': '<b>Processes:</b> Managed tickets in ServiceNow and provided specialized technical support.',

            'edu.title': 'Education',
            'edu.1.date': '2024 – Present',
            'edu.1.title': 'Bachelor’s in Software Engineering',
            'edu.1.text': 'Building a solid foundation in programming, systems architecture, development methodologies and requirements engineering.',
            'edu.2.title': 'Bachelor’s in Computer Science',
            'edu.2.text': 'In-depth study of algorithms, data structures, theory of computation and systems architecture, focused on solving complex problems and building high-performance software.',
            'edu.3.date': '2009 – Present',
            'edu.3.title': 'Fluent English',
            'edu.3.org': 'Florida, United States',
            'edu.3.li3': 'Years of cultural experience and immersion that led to fluency in the language.',
            'edu.3.li4': 'Always learning independently, which led to a broad command of the language in a global environment.',

            'skills.title': 'My skills',
            'skills.lead': 'Software Developer focused on the Microsoft ecosystem (.NET/C#) and Java. Expertise in process optimization with Power Platform, with a track record of cutting delivery times by 30%. Skilled in Java, React, SQL, Power BI and Agile methodologies, combined with fluent English.',
            'skills.tech': 'Technical skills',
            'skills.data': 'Tools &amp; Platforms',
            'skills.soft': 'Soft skills &amp; more',
            'skills.advanced': 'Advanced',
            'skills.solid': 'Proficient',
            'skills.meter': 'Level {v} of 100',
            'skills.agile': 'Agile Methodologies',
            'skills.excel': 'Advanced Excel',
            'skills.chip1': 'Problem Solving',
            'skills.chip2': 'Web Development',
            'skills.chip3': 'Fluent English',
            'skills.chip4': 'Software Engineering',
            'skills.ai': 'AI (Proficient)',

            'projects.title': 'My projects',
            'projects.prev': 'Previous projects',
            'projects.next': 'Next projects',
            'projects.1.alt': 'Preview of the Full-Stack Finance Tracker project',
            'projects.1.title': 'Finance Tracker',
            'projects.1.text': 'Personal finance app with a Java and Spring Boot API, MySQL persistence and a responsive interface.',
            'projects.2.alt': 'Preview of the Grand Prix PitStop Manager project',
            'projects.2.kind': 'Console App',
            'projects.2.text': 'Pit stop telemetry and logistics system built with C# and .NET, designed for real-time analysis and decision-making.',
            'projects.3.alt': 'Preview of the ReservasJá project',
            'projects.3.text': 'System built to modernize and scale room rentals on the Maraú Peninsula (Brazil), turning local homes into organized lodging.',
            'projects.4.alt': 'Preview of the Vintém Bank project',
            'projects.4.text': 'Fictional digital bank with Pix (Brazil’s instant payments), transfers and statements. Java and Spring Boot API with atomic transactions, concurrency control and automated tests.',

            'contact.title': 'Let’s talk?',
            'contact.intro': 'Currently open to new opportunities, connections and conversations about technology, software development and innovation. Feel free to reach out!',
            'contact.email': 'Email',
            'contact.whatsapp': 'Send a message',
            'copy.aria': 'Copy email',

            'footer.rights': 'All rights reserved.',
            'footer.made': 'Made with',
            'footer.and': 'and',
            'footer.where': 'in Brazil.',
            'footer.love': 'love',
            'footer.coffee': 'coffee'
        },

        es: {
            'meta.title': 'Lucas Erick | Portafolio',
            'meta.description': 'Portafolio de Lucas Erick, estudiante de Ingeniería de Software en la PUC Minas. Desarrollador enfocado en C#, Java y .NET.',
            'lang.label': 'Idioma',
            'menu.open': 'Abrir menú',
            'menu.close': 'Cerrar menú',
            'typing': ['Ingeniería de Software', 'Desarrollo FullStack', 'Análisis de Datos'],
            'copy.label': 'Copiar',
            'copy.done': 'Copiado',
            'copy.manual': 'Copia manualmente',
            'copy.statusOk': 'Correo copiado',
            'copy.statusFail': 'No se pudo copiar. Selecciona el correo y cópialo manualmente.',

            'skip': 'Saltar al contenido',
            'nav.home': 'Lucas Erick, volver al inicio',
            'nav.sections': 'Secciones',
            'nav.about': 'Sobre mí',
            'nav.experience': 'Experiencia',
            'nav.education': 'Formación',
            'nav.skills': 'Competencias',
            'nav.myProjects': 'Mis proyectos',
            'nav.projects': 'Proyectos',
            'nav.contact': 'Contacto',

            'hero.hello': 'Hola, soy',
            'hero.typingSr': 'Ingeniería de Software, Desarrollo FullStack, Análisis de Datos',
            'hero.lead': 'Estudiante de Ingeniería de Software en la <b>PUC Minas</b>. Desarrollador enfocado en soluciones robustas con <b>C#</b>, <b>Java</b> y <b>.NET</b>, uniendo la tecnología con la eficiencia de los procesos.',
            'hero.cta': 'Ver trayectoria',
            'hero.connect': 'Conectar',
            'hero.nowLabel': 'Ahora',
            'hero.now': 'Becario de TI en <b>Usiminas</b>, automatizando procesos de RR. HH. con Python',
            'run.aria': 'Resumen del perfil',
            'run.file': 'Perfil.java',
            'run.done': 'completado',
            'run.profile': 'Perfil',
            'run.education': 'Formación',
            'run.educationValue': 'Ingeniería de Software, PUC Minas',
            'run.stackValue': 'C#, Java y .NET',
            'run.focus': 'Enfoque actual',
            'run.focusValue': 'Scripts de automatización de procesos',
            'run.base': 'Ubicación',
            'run.baseValue': 'Belo Horizonte, Brasil',
            'run.result': 'Abierto a nuevas oportunidades',

            'about.title': 'Sobre mí',
            'about.caption': 'Estudiante de Ingeniería de Software',
            'about.subtitle': 'Perfil profesional',
            'about.p1': 'Estudiante de <strong>Ingeniería de Software</strong> en la <strong>PUC Minas</strong>. Soy un desarrollador enfocado en crear soluciones robustas con <strong class="hl">C#</strong>, <strong class="hl">Java</strong> y <strong class="hl">.NET</strong>, uniendo el rigor técnico con la eficiencia de los procesos.',
            'about.p2': 'Con experiencia en los sectores de tecnología y minería, tengo una base sólida en programación y metodologías ágiles. Busco usar mis conocimientos técnicos para impulsar la innovación, resolver desafíos complejos e impactar positivamente en las organizaciones, siempre con foco en el aprendizaje continuo.',
            'about.location': 'Ubicación',
            'about.locationValue': 'Belo Horizonte, MG, Brasil',
            'about.international': 'Experiencia internacional',
            'about.trip1': '<b>Florida, Estados Unidos</b> Inmersión cultural con práctica del idioma inglés.',
            'about.trip2': '<b>Barcelona y Madrid, España</b> Inmersión cultural con práctica del idioma español.',
            'about.trip3': '<b>París, Francia</b> Inmersión cultural con práctica de los idiomas inglés y francés.',
            'about.interests': 'Intereses',
            'about.interestsValue': 'Desarrollo FullStack, Inteligencia Artificial y Análisis de Datos.',

            'exp.title': 'Experiencia profesional',
            'exp.itIntern': 'Becario de TI',
            'exp.1.date': 'Oct 2026 – Actualidad',
            'exp.1.n1': '<b>Automatización de Procesos:</b> Automatización de rutinas del área de Recursos Humanos.',
            'exp.1.n2': '<b>Desarrollo en Python:</b> Creación de scripts para ejecutar estas automatizaciones.',
            'exp.1.n3': '<b>Análisis de Datos:</b> Análisis de los datos del área de RR. HH.',
            'exp.2.date': 'Mar 2026 – Jul 2026',
            'exp.2.role': 'Becario de Desarrollo de Software',
            'exp.2.n1': '<b>Interfaz:</b> Reestructuración de la interfaz del TOTVS RM utilizado por la empresa.',
            'exp.2.n2': '<b>Desarrollo:</b> Programación de funciones en TypeScript.',
            'exp.2.n3': '<b>Gestión de Datos:</b> Gestión de los datos del TOTVS RM con MySQL.',
            'exp.3.date': 'Abr 2025 – Mar 2026',
            'exp.3.role': 'Becario de Ingeniería',
            'exp.3.n1': '<b>Desarrollo Low-Code:</b> Creación de una aplicación en Power Apps para el seguimiento de muestras.',
            'exp.3.n2': '<b>Optimización de Procesos:</b> Reducción del 30% en el tiempo de entrega y mejora del flujo de trabajo.',
            'exp.3.n3': '<b>Gestión de Datos:</b> Análisis, actualización y garantía de la integridad de bases de datos técnicas.',
            'exp.4.date': 'Feb 2023 – Feb 2024',
            'exp.4.n1': '<b>Soporte e Infraestructura:</b> Mantenimiento de estaciones de trabajo vía SCCM y Windows 10/11.',
            'exp.4.n2': '<b>Gestión de Accesos:</b> Administración de usuarios en Active Directory.',
            'exp.4.n3': '<b>Procesos:</b> Gestión de incidencias vía ServiceNow y soporte técnico especializado.',

            'edu.title': 'Formación académica',
            'edu.1.date': '2024 – Actualidad',
            'edu.1.title': 'Grado en Ingeniería de Software',
            'edu.1.text': 'Desarrollo de bases sólidas en programación, arquitectura de sistemas, metodologías de desarrollo e ingeniería de requisitos.',
            'edu.2.title': 'Grado en Ciencias de la Computación',
            'edu.2.text': 'Estudio en profundidad de algoritmos, estructuras de datos, teoría de la computación y arquitectura de sistemas, con foco en la resolución de problemas complejos y el desarrollo de software de alto rendimiento.',
            'edu.3.date': '2009 – Actualidad',
            'edu.3.title': 'Inglés fluido',
            'edu.3.org': 'Florida, Estados Unidos',
            'edu.3.li3': 'Experiencia e inmersión cultural a lo largo de los años que garantizaron la fluidez en el idioma.',
            'edu.3.li4': 'Siempre buscando aprender de forma autónoma, lo que me llevó a una amplia comprensión del idioma en un entorno global.',

            'skills.title': 'Mis competencias',
            'skills.lead': 'Desarrollador de software enfocado en el ecosistema Microsoft (.NET/C#) y Java. Experiencia en optimización de procesos con Power Platform, con un historial de reducción del 30% en los tiempos de entrega. Competencias en Java, React, SQL, Power BI y metodologías ágiles, junto con inglés fluido.',
            'skills.tech': 'Habilidades técnicas',
            'skills.data': 'Herramientas y plataformas',
            'skills.soft': 'Soft skills y otros',
            'skills.advanced': 'Avanzado',
            'skills.solid': 'Sólido',
            'skills.meter': 'Nivel {v} de 100',
            'skills.agile': 'Metodologías Ágiles',
            'skills.excel': 'Excel Avanzado',
            'skills.chip1': 'Resolución de Problemas',
            'skills.chip2': 'Desarrollo Web',
            'skills.chip3': 'Inglés fluido',
            'skills.chip4': 'Ingeniería de Software',
            'skills.ai': 'IA (Sólido)',

            'projects.title': 'Mis proyectos',
            'projects.prev': 'Proyectos anteriores',
            'projects.next': 'Proyectos siguientes',
            'projects.1.alt': 'Vista previa del proyecto Control Financiero Full-Stack',
            'projects.1.title': 'Control Financiero',
            'projects.1.text': 'Aplicación de gestión financiera con API en Java y Spring Boot, persistencia en MySQL e interfaz responsive.',
            'projects.2.alt': 'Vista previa del proyecto Grand Prix PitStop Manager',
            'projects.2.kind': 'Aplicación de consola',
            'projects.2.text': 'Sistema de telemetría y logística de boxes con C# y .NET, orientado al análisis y la toma de decisiones en tiempo real.',
            'projects.3.alt': 'Vista previa del proyecto ReservasJá',
            'projects.3.text': 'Sistema desarrollado para modernizar y escalar el alquiler de habitaciones en la Península de Maraú (Brasil), transformando viviendas locales en alojamientos organizados.',
            'projects.4.alt': 'Vista previa del proyecto Vintém Bank',
            'projects.4.text': 'Banco digital ficticio con Pix (pagos instantáneos de Brasil), transferencias y extracto. API en Java y Spring Boot con transacciones atómicas, control de concurrencia y pruebas automatizadas.',

            'contact.title': '¿Hablamos?',
            'contact.intro': 'Actualmente abierto a nuevas oportunidades, conexiones y conversaciones sobre tecnología, desarrollo de software e innovación. ¡No dudes en ponerte en contacto!',
            'contact.email': 'Correo',
            'contact.whatsapp': 'Enviar mensaje',
            'copy.aria': 'Copiar correo',

            'footer.rights': 'Todos los derechos reservados.',
            'footer.made': 'Hecho con',
            'footer.and': 'y',
            'footer.where': 'en Brasil.',
            'footer.love': 'amor',
            'footer.coffee': 'café'
        },

        fr: {
            'meta.title': 'Lucas Erick | Portfolio',
            'meta.description': 'Portfolio de Lucas Erick, étudiant en génie logiciel à la PUC Minas. Développeur spécialisé en C#, Java et .NET.',
            'lang.label': 'Langue',
            'menu.open': 'Ouvrir le menu',
            'menu.close': 'Fermer le menu',
            'typing': ['Génie logiciel', 'Développement Full-Stack', 'Analyse de données'],
            'copy.label': 'Copier',
            'copy.done': 'Copié',
            'copy.manual': 'Copiez manuellement',
            'copy.statusOk': 'E-mail copié',
            'copy.statusFail': 'Impossible de copier. Sélectionnez l’e-mail et copiez-le manuellement.',

            'skip': 'Aller au contenu',
            'nav.home': 'Lucas Erick, retour en haut',
            'nav.sections': 'Sections',
            'nav.about': 'À propos',
            'nav.experience': 'Expérience',
            'nav.education': 'Formation',
            'nav.skills': 'Compétences',
            'nav.myProjects': 'Mes projets',
            'nav.projects': 'Projets',
            'nav.contact': 'Contact',

            'hero.hello': 'Bonjour, je suis',
            'hero.typingSr': 'Génie logiciel, Développement Full-Stack, Analyse de données',
            'hero.lead': 'Étudiant en génie logiciel à la <b>PUC Minas</b>. Développeur axé sur des solutions robustes en <b>C#</b>, <b>Java</b> et <b>.NET</b>, alliant technologie et efficacité des processus.',
            'hero.cta': 'Voir mon parcours',
            'hero.connect': 'Se connecter',
            'hero.nowLabel': 'En ce moment',
            'hero.now': 'Stagiaire informatique chez <b>Usiminas</b>, j’automatise des processus RH avec Python',
            'run.aria': 'Résumé du profil',
            'run.file': 'Profil.java',
            'run.done': 'terminé',
            'run.profile': 'Profil',
            'run.education': 'Formation',
            'run.educationValue': 'Génie logiciel, PUC Minas',
            'run.stackValue': 'C#, Java et .NET',
            'run.focus': 'Focus actuel',
            'run.focusValue': 'Scripts d’automatisation de processus',
            'run.base': 'Basé à',
            'run.baseValue': 'Belo Horizonte, Brésil',
            'run.result': 'Ouvert à de nouvelles opportunités',

            'about.title': 'À propos de moi',
            'about.caption': 'Étudiant en génie logiciel',
            'about.subtitle': 'Profil professionnel',
            'about.p1': 'Étudiant en <strong>génie logiciel</strong> à la <strong>PUC Minas</strong>. Je suis un développeur axé sur la création de solutions robustes en <strong class="hl">C#</strong>, <strong class="hl">Java</strong> et <strong class="hl">.NET</strong>, alliant rigueur technique et efficacité des processus.',
            'about.p2': 'Fort d’une expérience dans les secteurs de la technologie et de l’industrie minière, je dispose de solides bases en programmation et en méthodes agiles. Je souhaite mettre mes compétences techniques au service de l’innovation, résoudre des problèmes complexes et avoir un impact positif sur les organisations, toujours dans une démarche d’apprentissage continu.',
            'about.location': 'Localisation',
            'about.locationValue': 'Belo Horizonte, MG, Brésil',
            'about.international': 'Expérience internationale',
            'about.trip1': '<b>Floride, États-Unis</b> Immersion culturelle avec pratique de l’anglais.',
            'about.trip2': '<b>Barcelone et Madrid, Espagne</b> Immersion culturelle avec pratique de l’espagnol.',
            'about.trip3': '<b>Paris, France</b> Immersion culturelle avec pratique de l’anglais et du français.',
            'about.interests': 'Centres d’intérêt',
            'about.interestsValue': 'Développement Full-Stack, intelligence artificielle et analyse de données.',

            'exp.title': 'Expérience professionnelle',
            'exp.itIntern': 'Stagiaire informatique',
            'exp.1.date': 'Oct. 2026 – Aujourd’hui',
            'exp.1.n1': '<b>Automatisation des processus :</b> automatisation de tâches du service des Ressources Humaines.',
            'exp.1.n2': '<b>Développement Python :</b> création de scripts pour exécuter ces automatisations.',
            'exp.1.n3': '<b>Analyse de données :</b> analyse des données du service RH.',
            'exp.2.date': 'Mars 2026 – Juil. 2026',
            'exp.2.role': 'Stagiaire en développement logiciel',
            'exp.2.n1': '<b>Interface :</b> refonte de l’interface du TOTVS RM utilisé par l’entreprise.',
            'exp.2.n2': '<b>Développement :</b> programmation de fonctions en TypeScript.',
            'exp.2.n3': '<b>Gestion des données :</b> gestion des données du TOTVS RM avec MySQL.',
            'exp.3.date': 'Avr. 2025 – Mars 2026',
            'exp.3.role': 'Stagiaire ingénieur',
            'exp.3.n1': '<b>Développement low-code :</b> création d’une application Power Apps pour le suivi des échantillons.',
            'exp.3.n2': '<b>Optimisation des processus :</b> réduction de 30 % du délai de livraison et amélioration du workflow.',
            'exp.3.n3': '<b>Gestion des données :</b> analyse, mise à jour et garantie de l’intégrité des bases de données techniques.',
            'exp.4.date': 'Févr. 2023 – Févr. 2024',
            'exp.4.n1': '<b>Support et infrastructure :</b> maintenance des postes de travail via SCCM et Windows 10/11.',
            'exp.4.n2': '<b>Gestion des accès :</b> administration des utilisateurs dans Active Directory.',
            'exp.4.n3': '<b>Processus :</b> gestion des tickets via ServiceNow et support technique spécialisé.',

            'edu.title': 'Parcours académique',
            'edu.1.date': '2024 – Aujourd’hui',
            'edu.1.title': 'Bachelor en génie logiciel',
            'edu.1.text': 'Acquisition de bases solides en programmation, architecture des systèmes, méthodologies de développement et ingénierie des exigences.',
            'edu.2.title': 'Bachelor en informatique',
            'edu.2.text': 'Étude approfondie des algorithmes, des structures de données, de la théorie de la calculabilité et de l’architecture des systèmes, axée sur la résolution de problèmes complexes et le développement de logiciels performants.',
            'edu.3.date': '2009 – Aujourd’hui',
            'edu.3.title': 'Anglais courant',
            'edu.3.org': 'Floride, États-Unis',
            'edu.3.li3': 'Des années d’expérience et d’immersion culturelle qui m’ont permis de parler couramment.',
            'edu.3.li4': 'Toujours en apprentissage autonome, ce qui m’a permis d’acquérir une large maîtrise de la langue dans un environnement international.',

            'skills.title': 'Mes compétences',
            'skills.lead': 'Développeur logiciel spécialisé dans l’écosystème Microsoft (.NET/C#) et Java. Expertise en optimisation des processus avec Power Platform, avec une réduction de 30 % des délais de livraison à mon actif. Compétences en Java, React, SQL, Power BI et méthodes agiles, associées à un anglais courant.',
            'skills.tech': 'Compétences techniques',
            'skills.data': 'Outils et plateformes',
            'skills.soft': 'Soft skills et autres',
            'skills.advanced': 'Avancé',
            'skills.solid': 'Solide',
            'skills.meter': 'Niveau {v} sur 100',
            'skills.agile': 'Méthodes agiles',
            'skills.excel': 'Excel avancé',
            'skills.chip1': 'Résolution de problèmes',
            'skills.chip2': 'Développement web',
            'skills.chip3': 'Anglais courant',
            'skills.chip4': 'Génie logiciel',
            'skills.ai': 'IA (Solide)',

            'projects.title': 'Mes projets',
            'projects.prev': 'Projets précédents',
            'projects.next': 'Projets suivants',
            'projects.1.alt': 'Aperçu du projet Suivi financier Full-Stack',
            'projects.1.title': 'Suivi financier',
            'projects.1.text': 'Application de gestion financière avec une API en Java et Spring Boot, persistance MySQL et interface responsive.',
            'projects.2.alt': 'Aperçu du projet Grand Prix PitStop Manager',
            'projects.2.kind': 'Application console',
            'projects.2.text': 'Système de télémétrie et de logistique des stands en C# et .NET, conçu pour l’analyse et la prise de décision en temps réel.',
            'projects.3.alt': 'Aperçu du projet ReservasJá',
            'projects.3.text': 'Système développé pour moderniser et développer la location de chambres sur la péninsule de Maraú (Brésil), en transformant des logements locaux en hébergements organisés.',
            'projects.4.alt': 'Aperçu du projet Vintém Bank',
            'projects.4.text': 'Banque numérique fictive avec Pix (paiement instantané brésilien), virements et relevé de compte. API en Java et Spring Boot avec transactions atomiques, gestion de la concurrence et tests automatisés.',

            'contact.title': 'On en discute ?',
            'contact.intro': 'Actuellement ouvert à de nouvelles opportunités, rencontres et échanges sur la technologie, le développement logiciel et l’innovation. N’hésitez pas à me contacter !',
            'contact.email': 'E-mail',
            'contact.whatsapp': 'Envoyer un message',
            'copy.aria': 'Copier l’e-mail',

            'footer.rights': 'Tous droits réservés.',
            'footer.made': 'Fait avec',
            'footer.and': 'et',
            'footer.where': 'au Brésil.',
            'footer.love': 'amour',
            'footer.coffee': 'café'
        },

        de: {
            'meta.title': 'Lucas Erick | Portfolio',
            'meta.description': 'Portfolio von Lucas Erick, Student der Softwaretechnik an der PUC Minas. Entwickler mit Fokus auf C#, Java und .NET.',
            'lang.label': 'Sprache',
            'menu.open': 'Menü öffnen',
            'menu.close': 'Menü schließen',
            'typing': ['Softwaretechnik', 'Full-Stack-Entwicklung', 'Datenanalyse'],
            'copy.label': 'Kopieren',
            'copy.done': 'Kopiert',
            'copy.manual': 'Manuell kopieren',
            'copy.statusOk': 'E-Mail kopiert',
            'copy.statusFail': 'Kopieren nicht möglich. Bitte die E-Mail-Adresse markieren und manuell kopieren.',

            'skip': 'Zum Inhalt springen',
            'nav.home': 'Lucas Erick, zurück zum Anfang',
            'nav.sections': 'Abschnitte',
            'nav.about': 'Über mich',
            'nav.experience': 'Erfahrung',
            'nav.education': 'Ausbildung',
            'nav.skills': 'Kompetenzen',
            'nav.myProjects': 'Projekte',
            'nav.projects': 'Projekte',
            'nav.contact': 'Kontakt',

            'hero.hello': 'Hallo, ich bin',
            'hero.typingSr': 'Softwaretechnik, Full-Stack-Entwicklung, Datenanalyse',
            'hero.lead': 'Student der Softwaretechnik an der <b>PUC Minas</b>. Entwickler mit Fokus auf robuste Lösungen mit <b>C#</b>, <b>Java</b> und <b>.NET</b> – ich verbinde Technologie mit effizienten Prozessen.',
            'hero.cta': 'Werdegang ansehen',
            'hero.connect': 'Vernetzen',
            'hero.nowLabel': 'Aktuell',
            'hero.now': 'IT-Praktikant bei <b>Usiminas</b>, automatisiere HR-Prozesse mit Python',
            'run.aria': 'Profilübersicht',
            'run.file': 'Profil.java',
            'run.done': 'abgeschlossen',
            'run.profile': 'Profil',
            'run.education': 'Studium',
            'run.educationValue': 'Softwaretechnik, PUC Minas',
            'run.stackValue': 'C#, Java und .NET',
            'run.focus': 'Aktueller Fokus',
            'run.focusValue': 'Skripte zur Prozessautomatisierung',
            'run.base': 'Standort',
            'run.baseValue': 'Belo Horizonte, Brasilien',
            'run.result': 'Offen für neue Möglichkeiten',

            'about.title': 'Über mich',
            'about.caption': 'Student der Softwaretechnik',
            'about.subtitle': 'Berufliches Profil',
            'about.p1': 'Student der <strong>Softwaretechnik</strong> an der <strong>PUC Minas</strong>. Als Entwickler konzentriere ich mich auf robuste Lösungen mit <strong class="hl">C#</strong>, <strong class="hl">Java</strong> und <strong class="hl">.NET</strong> und verbinde technische Sorgfalt mit effizienten Prozessen.',
            'about.p2': 'Durch meine Erfahrung in der Technologie- und Bergbaubranche verfüge ich über ein solides Fundament in Programmierung und agilen Methoden. Ich möchte mein technisches Wissen einsetzen, um Innovation voranzutreiben, komplexe Herausforderungen zu lösen und Organisationen positiv zu prägen – stets mit dem Fokus auf kontinuierliches Lernen.',
            'about.location': 'Standort',
            'about.locationValue': 'Belo Horizonte, MG, Brasilien',
            'about.international': 'Auslandserfahrung',
            'about.trip1': '<b>Florida, USA</b> Kulturelle Immersion mit Praxis in Englisch.',
            'about.trip2': '<b>Barcelona und Madrid, Spanien</b> Kulturelle Immersion mit Praxis in Spanisch.',
            'about.trip3': '<b>Paris, Frankreich</b> Kulturelle Immersion mit Praxis in Englisch und Französisch.',
            'about.interests': 'Interessen',
            'about.interestsValue': 'Full-Stack-Entwicklung, Künstliche Intelligenz und Datenanalyse.',

            'exp.title': 'Berufserfahrung',
            'exp.itIntern': 'IT-Praktikant',
            'exp.1.date': 'Okt. 2026 – heute',
            'exp.1.n1': '<b>Prozessautomatisierung:</b> Automatisierung von Abläufen im Personalwesen (HR).',
            'exp.1.n2': '<b>Python-Entwicklung:</b> Erstellung von Skripten zur Ausführung dieser Automatisierungen.',
            'exp.1.n3': '<b>Datenanalyse:</b> Analyse der Daten der Personalabteilung.',
            'exp.2.date': 'März 2026 – Juli 2026',
            'exp.2.role': 'Praktikant Softwareentwicklung',
            'exp.2.n1': '<b>Benutzeroberfläche:</b> Neugestaltung der Oberfläche des im Unternehmen eingesetzten TOTVS RM.',
            'exp.2.n2': '<b>Entwicklung:</b> Programmierung von Funktionen in TypeScript.',
            'exp.2.n3': '<b>Datenmanagement:</b> Verwaltung der TOTVS-RM-Daten mit MySQL.',
            'exp.3.date': 'Apr. 2025 – März 2026',
            'exp.3.role': 'Praktikant Ingenieurwesen',
            'exp.3.n1': '<b>Low-Code-Entwicklung:</b> Entwicklung einer Power-Apps-Anwendung zur Probenverfolgung.',
            'exp.3.n2': '<b>Prozessoptimierung:</b> Verkürzung der Lieferzeit um 30 % und Verbesserung des Workflows.',
            'exp.3.n3': '<b>Datenmanagement:</b> Analyse, Aktualisierung und Sicherstellung der Integrität technischer Datenbanken.',
            'exp.4.date': 'Feb. 2023 – Feb. 2024',
            'exp.4.n1': '<b>Support &amp; Infrastruktur:</b> Wartung von Arbeitsplatzrechnern über SCCM und Windows 10/11.',
            'exp.4.n2': '<b>Zugriffsverwaltung:</b> Benutzerverwaltung im Active Directory.',
            'exp.4.n3': '<b>Prozesse:</b> Ticketmanagement über ServiceNow und spezialisierter technischer Support.',

            'edu.title': 'Akademischer Werdegang',
            'edu.1.date': '2024 – heute',
            'edu.1.title': 'Bachelor in Softwaretechnik',
            'edu.1.text': 'Aufbau solider Grundlagen in Programmierung, Systemarchitektur, Entwicklungsmethoden und Requirements Engineering.',
            'edu.2.title': 'Bachelor in Informatik',
            'edu.2.text': 'Vertiefte Auseinandersetzung mit Algorithmen, Datenstrukturen, theoretischer Informatik und Systemarchitektur, mit Fokus auf die Lösung komplexer Probleme und die Entwicklung leistungsstarker Software.',
            'edu.3.date': '2009 – heute',
            'edu.3.title': 'Fließend Englisch',
            'edu.3.org': 'Florida, USA',
            'edu.3.li3': 'Jahrelange kulturelle Erfahrung und Immersion, die zu fließenden Sprachkenntnissen geführt haben.',
            'edu.3.li4': 'Stetiges selbstständiges Lernen, das zu einem umfassenden Sprachverständnis in einem globalen Umfeld geführt hat.',

            'skills.title': 'Meine Kompetenzen',
            'skills.lead': 'Softwareentwickler mit Schwerpunkt auf dem Microsoft-Ökosystem (.NET/C#) und Java. Expertise in Prozessoptimierung mit der Power Platform – nachweislich 30 % kürzere Lieferzeiten. Kenntnisse in Java, React, SQL, Power BI und agilen Methoden sowie fließendes Englisch.',
            'skills.tech': 'Technische Skills',
            'skills.data': 'Tools &amp; Plattformen',
            'skills.soft': 'Soft Skills &amp; Weiteres',
            'skills.advanced': 'Fortgeschritten',
            'skills.solid': 'Solide',
            'skills.meter': 'Stufe {v} von 100',
            'skills.agile': 'Agile Methoden',
            'skills.excel': 'Excel (fortgeschritten)',
            'skills.chip1': 'Problemlösung',
            'skills.chip2': 'Webentwicklung',
            'skills.chip3': 'Fließend Englisch',
            'skills.chip4': 'Softwaretechnik',
            'skills.ai': 'KI (Solide)',

            'projects.title': 'Meine Projekte',
            'projects.prev': 'Vorherige Projekte',
            'projects.next': 'Nächste Projekte',
            'projects.1.alt': 'Vorschau des Full-Stack-Projekts Finanzverwaltung',
            'projects.1.title': 'Finanzverwaltung',
            'projects.1.text': 'Anwendung zur Finanzverwaltung mit Java- und Spring-Boot-API, MySQL-Persistenz und responsiver Oberfläche.',
            'projects.2.alt': 'Vorschau des Projekts Grand Prix PitStop Manager',
            'projects.2.kind': 'Konsolenanwendung',
            'projects.2.text': 'Telemetrie- und Boxenlogistiksystem mit C# und .NET für Analysen und Entscheidungen in Echtzeit.',
            'projects.3.alt': 'Vorschau des Projekts ReservasJá',
            'projects.3.text': 'System zur Modernisierung und Skalierung der Zimmervermietung auf der Halbinsel Maraú (Brasilien), das private Häuser in organisierte Unterkünfte verwandelt.',
            'projects.4.alt': 'Vorschau des Projekts Vintém Bank',
            'projects.4.text': 'Fiktive Digitalbank mit Pix (brasilianische Sofortzahlung), Überweisungen und Kontoauszug. Java- und Spring-Boot-API mit atomaren Transaktionen, Nebenläufigkeitskontrolle und automatisierten Tests.',

            'contact.title': 'Lust auf ein Gespräch?',
            'contact.intro': 'Ich bin offen für neue Möglichkeiten, Kontakte und Gespräche über Technologie, Softwareentwicklung und Innovation. Melden Sie sich gerne!',
            'contact.email': 'E-Mail',
            'contact.whatsapp': 'Nachricht senden',
            'copy.aria': 'E-Mail-Adresse kopieren',

            'footer.rights': 'Alle Rechte vorbehalten.',
            'footer.made': 'Mit',
            'footer.and': 'und',
            'footer.where': 'in Brasilien gemacht.',
            'footer.love': 'Liebe',
            'footer.coffee': 'Kaffee'
        },

        it: {
            'meta.title': 'Lucas Erick | Portfolio',
            'meta.description': 'Portfolio di Lucas Erick, studente di Ingegneria del Software presso la PUC Minas. Sviluppatore focalizzato su C#, Java e .NET.',
            'lang.label': 'Lingua',
            'menu.open': 'Apri menu',
            'menu.close': 'Chiudi menu',
            'typing': ['Ingegneria del Software', 'Sviluppo Full-Stack', 'Analisi dei Dati'],
            'copy.label': 'Copia',
            'copy.done': 'Copiato',
            'copy.manual': 'Copia manualmente',
            'copy.statusOk': 'Email copiata',
            'copy.statusFail': 'Impossibile copiare. Seleziona l’email e copiala manualmente.',

            'skip': 'Vai al contenuto',
            'nav.home': 'Lucas Erick, torna all’inizio',
            'nav.sections': 'Sezioni',
            'nav.about': 'Chi sono',
            'nav.experience': 'Esperienza',
            'nav.education': 'Formazione',
            'nav.skills': 'Competenze',
            'nav.myProjects': 'I miei progetti',
            'nav.projects': 'Progetti',
            'nav.contact': 'Contatti',

            'hero.hello': 'Ciao, sono',
            'hero.typingSr': 'Ingegneria del Software, Sviluppo Full-Stack, Analisi dei Dati',
            'hero.lead': 'Studente di Ingegneria del Software presso la <b>PUC Minas</b>. Sviluppatore focalizzato su soluzioni robuste con <b>C#</b>, <b>Java</b> e <b>.NET</b>, unendo la tecnologia all’efficienza dei processi.',
            'hero.cta': 'Vedi il percorso',
            'hero.connect': 'Collegati',
            'hero.nowLabel': 'Ora',
            'hero.now': 'Stagista IT presso <b>Usiminas</b>, automatizzo processi HR con Python',
            'run.aria': 'Riepilogo del profilo',
            'run.file': 'Profilo.java',
            'run.done': 'completato',
            'run.profile': 'Profilo',
            'run.education': 'Formazione',
            'run.educationValue': 'Ingegneria del Software, PUC Minas',
            'run.stackValue': 'C#, Java e .NET',
            'run.focus': 'Focus attuale',
            'run.focusValue': 'Script di automazione dei processi',
            'run.base': 'Sede',
            'run.baseValue': 'Belo Horizonte, Brasile',
            'run.result': 'Aperto a nuove opportunità',

            'about.title': 'Chi sono',
            'about.caption': 'Studente di Ingegneria del Software',
            'about.subtitle': 'Profilo professionale',
            'about.p1': 'Studente di <strong>Ingegneria del Software</strong> presso la <strong>PUC Minas</strong>. Sono uno sviluppatore focalizzato sulla creazione di soluzioni robuste con <strong class="hl">C#</strong>, <strong class="hl">Java</strong> e <strong class="hl">.NET</strong>, unendo rigore tecnico ed efficienza dei processi.',
            'about.p2': 'Con esperienza nei settori della tecnologia e dell’industria mineraria, ho una solida base di programmazione e metodologie agili. Cerco di usare le mie competenze tecniche per promuovere l’innovazione, risolvere sfide complesse e avere un impatto positivo sulle organizzazioni, sempre con attenzione all’apprendimento continuo.',
            'about.location': 'Posizione',
            'about.locationValue': 'Belo Horizonte, MG, Brasile',
            'about.international': 'Esperienza internazionale',
            'about.trip1': '<b>Florida, Stati Uniti</b> Immersione culturale con pratica della lingua inglese.',
            'about.trip2': '<b>Barcellona e Madrid, Spagna</b> Immersione culturale con pratica della lingua spagnola.',
            'about.trip3': '<b>Parigi, Francia</b> Immersione culturale con pratica dell’inglese e del francese.',
            'about.interests': 'Interessi',
            'about.interestsValue': 'Sviluppo Full-Stack, Intelligenza Artificiale e Analisi dei Dati.',

            'exp.title': 'Esperienza professionale',
            'exp.itIntern': 'Stagista IT',
            'exp.1.date': 'Ott 2026 – Presente',
            'exp.1.n1': '<b>Automazione dei Processi:</b> automazione delle attività dell’area Risorse Umane.',
            'exp.1.n2': '<b>Sviluppo in Python:</b> creazione di script per eseguire queste automazioni.',
            'exp.1.n3': '<b>Analisi dei Dati:</b> analisi dei dati del settore HR.',
            'exp.2.date': 'Mar 2026 – Lug 2026',
            'exp.2.role': 'Stagista Sviluppo Software',
            'exp.2.n1': '<b>Interfaccia:</b> ristrutturazione dell’interfaccia del TOTVS RM utilizzato dall’azienda.',
            'exp.2.n2': '<b>Sviluppo:</b> programmazione di funzioni in TypeScript.',
            'exp.2.n3': '<b>Gestione dei Dati:</b> gestione dei dati del TOTVS RM con MySQL.',
            'exp.3.date': 'Apr 2025 – Mar 2026',
            'exp.3.role': 'Stagista di Ingegneria',
            'exp.3.n1': '<b>Sviluppo Low-Code:</b> creazione di un’app in Power Apps per il tracciamento dei campioni.',
            'exp.3.n2': '<b>Ottimizzazione dei Processi:</b> riduzione del 30% dei tempi di consegna e miglioramento del workflow.',
            'exp.3.n3': '<b>Gestione dei Dati:</b> analisi, aggiornamento e garanzia dell’integrità dei database tecnici.',
            'exp.4.date': 'Feb 2023 – Feb 2024',
            'exp.4.n1': '<b>Supporto e Infrastruttura:</b> manutenzione delle postazioni tramite SCCM e Windows 10/11.',
            'exp.4.n2': '<b>Gestione degli Accessi:</b> amministrazione degli utenti in Active Directory.',
            'exp.4.n3': '<b>Processi:</b> gestione dei ticket tramite ServiceNow e supporto tecnico specializzato.',

            'edu.title': 'Percorso accademico',
            'edu.1.date': '2024 – Presente',
            'edu.1.title': 'Laurea in Ingegneria del Software',
            'edu.1.text': 'Sviluppo di solide basi in programmazione, architettura dei sistemi, metodologie di sviluppo e ingegneria dei requisiti.',
            'edu.2.title': 'Laurea in Informatica',
            'edu.2.text': 'Studio approfondito di algoritmi, strutture dati, teoria della computazione e architettura dei sistemi, con focus sulla risoluzione di problemi complessi e sullo sviluppo di software ad alte prestazioni.',
            'edu.3.date': '2009 – Presente',
            'edu.3.title': 'Inglese fluente',
            'edu.3.org': 'Florida, Stati Uniti',
            'edu.3.li3': 'Esperienza e immersione culturale nel corso degli anni che hanno garantito la fluenza nella lingua.',
            'edu.3.li4': 'Sempre alla ricerca di un apprendimento autonomo, che ha portato a un’ampia padronanza della lingua in un contesto globale.',

            'skills.title': 'Le mie competenze',
            'skills.lead': 'Sviluppatore software focalizzato sull’ecosistema Microsoft (.NET/C#) e Java. Esperienza nell’ottimizzazione dei processi con Power Platform, con una riduzione documentata del 30% dei tempi di consegna. Competenze in Java, React, SQL, Power BI e metodologie Agile, unite a un inglese fluente.',
            'skills.tech': 'Competenze tecniche',
            'skills.data': 'Strumenti e piattaforme',
            'skills.soft': 'Soft skill e altro',
            'skills.advanced': 'Avanzato',
            'skills.solid': 'Solido',
            'skills.meter': 'Livello {v} su 100',
            'skills.agile': 'Metodologie Agile',
            'skills.excel': 'Excel Avanzato',
            'skills.chip1': 'Problem Solving',
            'skills.chip2': 'Sviluppo Web',
            'skills.chip3': 'Inglese fluente',
            'skills.chip4': 'Ingegneria del Software',
            'skills.ai': 'IA (Solido)',

            'projects.title': 'I miei progetti',
            'projects.prev': 'Progetti precedenti',
            'projects.next': 'Progetti successivi',
            'projects.1.alt': 'Anteprima del progetto Gestione Finanziaria Full-Stack',
            'projects.1.title': 'Gestione Finanziaria',
            'projects.1.text': 'Applicazione per la gestione finanziaria con API in Java e Spring Boot, persistenza su MySQL e interfaccia responsive.',
            'projects.2.alt': 'Anteprima del progetto Grand Prix PitStop Manager',
            'projects.2.kind': 'Applicazione console',
            'projects.2.text': 'Sistema di telemetria e logistica dei box con C# e .NET, pensato per l’analisi e il processo decisionale in tempo reale.',
            'projects.3.alt': 'Anteprima del progetto ReservasJá',
            'projects.3.text': 'Sistema sviluppato per modernizzare e scalare l’affitto di camere nella Penisola di Maraú (Brasile), trasformando le abitazioni locali in strutture ricettive organizzate.',
            'projects.4.alt': 'Anteprima del progetto Vintém Bank',
            'projects.4.text': 'Banca digitale fittizia con Pix (pagamenti istantanei brasiliani), bonifici ed estratto conto. API in Java e Spring Boot con transazioni atomiche, controllo della concorrenza e test automatizzati.',

            'contact.title': 'Parliamo?',
            'contact.intro': 'Attualmente aperto a nuove opportunità, contatti e confronti su tecnologia, sviluppo software e innovazione. Non esitare a contattarmi!',
            'contact.email': 'Email',
            'contact.whatsapp': 'Invia un messaggio',
            'copy.aria': 'Copia email',

            'footer.rights': 'Tutti i diritti riservati.',
            'footer.made': 'Fatto con',
            'footer.and': 'e',
            'footer.where': 'in Brasile.',
            'footer.love': 'amore',
            'footer.coffee': 'caffè'
        }
    };

    const originals = new WeakMap();   // textos em português lidos do HTML
    let current = 'pt';

    /* Texto de uma chave no idioma atual (cai para o inglês e depois para o português). */
    function t(key, lang) {
        lang = lang || current;
        for (const l of [lang, 'en', 'pt']) {
            if (T[l] && T[l][key] !== undefined) return T[l][key];
        }
        return key;
    }

    function original(el) {
        let o = originals.get(el);
        if (!o) {
            o = { html: el.innerHTML, attrs: {} };
            originals.set(el, o);
        }
        return o;
    }

    function translateContent(el, lang) {
        const o = original(el);
        const key = el.getAttribute('data-i18n');
        const html = lang === 'pt' ? o.html : (T[lang] && T[lang][key]) || o.html;
        if (el.innerHTML !== html) el.innerHTML = html;
    }

    function translateAttrs(el, lang) {
        const o = original(el);
        el.getAttribute('data-i18n-attr').split(';').forEach(pair => {
            const [attr, key] = pair.split(':').map(s => s.trim());
            if (!attr || !key) return;
            if (!(attr in o.attrs)) o.attrs[attr] = el.getAttribute(attr);
            let value = lang === 'pt' ? o.attrs[attr] : (T[lang] && T[lang][key]);
            if (value == null) value = o.attrs[attr];
            if (el.dataset.v !== undefined) value = String(value).replace('{v}', el.dataset.v);
            el.setAttribute(attr, value);
        });
    }

    /* ------------------------------------------------------------------
       Seletor de idioma
       ------------------------------------------------------------------ */
    const box = document.getElementById('lang');
    const btn = document.getElementById('lang-btn');
    const menu = document.getElementById('lang-menu');
    const code = document.getElementById('lang-code');

    function setMenuOpen(isOpen) {
        if (!btn || !menu) return;
        menu.hidden = !isOpen;
        btn.setAttribute('aria-expanded', String(isOpen));
    }

    function syncSwitcher() {
        if (code) code.textContent = current.toUpperCase();
        if (btn) btn.setAttribute('aria-label', t('lang.label') + ': ' + LANGS[current].name);
        if (menu) {
            menu.querySelectorAll('[data-lang]').forEach(item => {
                if (item.dataset.lang === current) item.setAttribute('aria-current', 'true');
                else item.removeAttribute('aria-current');
            });
        }
    }

    if (btn && menu && box) {
        btn.addEventListener('click', () => setMenuOpen(menu.hidden));
        menu.addEventListener('click', event => {
            const item = event.target.closest('[data-lang]');
            if (!item) return;
            setLanguage(item.dataset.lang, true);
            setMenuOpen(false);
            btn.focus();
        });
        document.addEventListener('click', event => {
            if (!menu.hidden && !box.contains(event.target)) setMenuOpen(false);
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !menu.hidden) {
                setMenuOpen(false);
                btn.focus();
            }
        });
    }

    /* ------------------------------------------------------------------
       Aplicar idioma
       ------------------------------------------------------------------ */
    function setLanguage(lang, remember) {
        if (!LANGS[lang]) lang = 'en';
        current = lang;

        document.querySelectorAll('[data-i18n]').forEach(el => translateContent(el, lang));
        document.querySelectorAll('[data-i18n-attr]').forEach(el => translateAttrs(el, lang));

        root.lang = LANGS[lang].locale;
        root.setAttribute('data-lang', lang);
        document.title = t('meta.title');
        const description = document.getElementById('meta-description');
        if (description) description.setAttribute('content', t('meta.description'));
        syncSwitcher();

        if (remember) {
            try { localStorage.setItem('lang', lang); } catch (e) { /* modo privado */ }
            // tira o ?lang= da barra de endereço para a escolha manual valer
            try {
                const url = new URL(window.location.href);
                if (url.searchParams.has('lang')) {
                    url.searchParams.delete('lang');
                    history.replaceState(null, '', url);
                }
            } catch (e) { /* navegador antigo */ }
        }

        root.classList.remove('i18n-pending');
        document.dispatchEvent(new CustomEvent('i18n:change', { detail: { lang } }));
    }

    window.I18N = {
        t: key => t(key),
        get lang() { return current; },
        set: lang => setLanguage(lang, true)
    };

    setLanguage(root.getAttribute('data-lang') || 'pt', false);
})();
