import { getLanguage, applyTranslations, onLanguageChange, updateMetadata } from './site.js';

const COPY = {
    pt: {
        heroMediaAlt: 'Miniatura do devlog de Mercado de Bairro com uma cena do mercadinho', heroVideo: 'Assistir ao devlog', heroCaption: 'Mercado de Bairro — gameplay e desenvolvimento, devlog #01.', closeVideo: 'Fechar vídeo',
        behindGameplay: 'Por trás do gameplay', behindProject: 'Por trás do projeto', caseProblem: 'Desafio técnico', caseSolution: 'Solução', caseResult: 'Resultado', casePending: 'Em preparação: documentação ainda não publicada.', caseNote: 'Campos em preparação indicam documentação ainda não publicada.',
        description: 'João Ricardo, desenvolvedor independente de jogos com Unity e C#. Gameplay, inteligência artificial e sistemas de jogo. Conheça meus projetos.',
        skipLink: 'Ir para o conteúdo', navLabel: 'Navegação principal', navProjects: 'Projetos', navAbout: 'Sobre', navTools: 'Ferramentas', navBlog: 'Blog',
        languageLabel: 'Selecionar idioma', contact: 'Vamos conversar', profileRole: 'Game Developer | Gameplay Systems | Unity/C#',
        bio: 'Meu foco está nos sistemas que fazem um jogo funcionar: IA, combate, movimentação e interações. Desenvolvo meus próprios jogos com Unity e C#.',
        viewProjects: 'Ver meus projetos', heroContact: 'Entrar em contato', socialLabel: 'Redes profissionais',
        toolsHeading: 'Ferramentas de trabalho', toolCsharp: 'Programação', toolUnity: 'Gameplay & protótipos', toolBlender: 'Modelagem 3D',
        aiLabel: 'I.A.', toolAi: 'Pesquisa & criação', toolCodex: 'Apoio ao desenvolvimento', toolGit: 'Versionamento',
        featuredHeading: 'Projetos selecionados', allGames: 'Mais jogos no itch.io',
        featuredAlt: 'Arte de capa de Mercado de Bairro: um mercadinho brasileiro', exploreProject: 'Conhecer o jogo',
        originalGame: 'Jogo autoral / Simulação', featuredDescription: 'Um simulador de mercadinho brasileiro, em primeira pessoa. Economia, estoque e clientes em uma rotina de bairro.',
        simulation: 'Simulação', myRole: 'Meu papel', featuredRole: 'Desenvolvimento & sistemas de gameplay', systemsLabel: 'Sistemas', featuredSystems: 'Economia, estoque e clientes', viewItch: 'Ver no itch.io',
        collectionHeading: 'Mais projetos', romeCategory: 'Ação & sobrevivência / Protótipo', thirdPerson: 'Terceira pessoa', openGame: 'Ver no itch.io',
        romeDescription: 'Roma antiga, hordas de mortos-vivos e combate em terceira pessoa. Desenvolvimento assistido por IA.',
        arenaCategory: 'Experiência gamificada', arenaDescription: 'Revisão que vira desafio. Missões, progressão e competição entre turmas.',
        education: 'Educação', openProject: 'Acessar projeto', details: 'Detalhes',
        radarCategory: 'Ferramenta & curadoria', radarDescription: 'Empresas, profissionais e portfólios para encontrar seu caminho nos games.', curation: 'Curadoria',
        otherProjects: 'Também por aqui:', aboutHeading: 'Sobre mim', aboutIntro: 'Gosto de transformar ideias em experiências jogáveis.',
        aboutOne: 'Sou formado em Análise e Desenvolvimento de Sistemas, com formação técnica em informática. Hoje, desenvolvo meus próprios jogos em Unity e C# e tenho experiência ensinando tecnologia.',
        aboutTwo: 'Gosto de experimentar mecânicas e resolver os problemas técnicos que aparecem pelo caminho. Mercado de Bairro e ROME OF THE DEAD representam bem isso. Meu interesse passa por jogos comerciais, serious games e experiências com personalidade própria.',
        blogDescription: 'Bastidores, experimentos e o que aprendo criando jogos.', openBlog: 'Visitar o blog', closeDetails: 'Fechar detalhes', accessLabel: 'Acessar',
        projects: {
            market: {
                title: 'Mercado de Bairro', category: 'Jogo autoral / Simulação',
                description: 'Um simulador de mercadinho brasileiro em primeira pessoa, com economia, estoque e clientes.',
                role: 'Desenvolvimento & sistemas de gameplay',
                highlights: ['Economia e estoque do mercadinho.', 'Clientes e rotina de atendimento.', 'Interação em primeira pessoa.']
            },
            rome: {
                title: 'ROME OF THE DEAD', category: 'Ação & sobrevivência / Protótipo',
                description: 'Ação e sobrevivência em terceira pessoa em uma Roma antiga tomada por mortos-vivos. Um protótipo para explorar o desenvolvimento de jogos com apoio de inteligência artificial.',
                role: 'Desenvolvimento independente com apoio de IA',
                highlights: ['Combate contra hordas de mortos-vivos.', 'Criaturas especiais e chefes.', 'Prototipagem de sistemas, combate e ambientação com IA.']
            },
            arena: {
                title: 'Arena SAEP', category: 'Experiência gamificada',
                description: 'Uma plataforma que transforma a revisão do SAEP em desafios com códigos físicos, progressão e ranking entre alunos e turmas.',
                role: 'Game systems, design de produto e desenvolvimento',
                technical: {
                    caseProblem: 'Retomar um desafio preservando vidas, erros e progresso da participação.',
                    caseSolution: 'restoreParticipationState reconstrói o estado e valida vidas, penalidades e progresso com Number.isFinite.',
                    caseResult: 'Restauração dos dados de participação no fluxo de retomada. Métricas de uso ainda não publicadas.'
                },
                highlights: ['Desafios com códigos físicos e progressão.', 'Ranking, pontuação e competição entre turmas.', 'Acompanhamento do desempenho dos alunos.']
            },
            radar: {
                title: 'Radar GameDev', category: 'Ferramenta & curadoria',
                description: 'Curadoria da indústria de jogos para ajudar estudantes a descobrir referências profissionais e construir portfólios com mais direção.',
                role: 'Design de produto, curadoria e desenvolvimento',
                technical: {
                    caseProblem: 'Localizar referências por seção, categoria, texto e tags.',
                    caseSolution: 'getFilteredResources combina os filtros; matchesQuery pesquisa título, descrição e metadados com texto normalizado.',
                    caseResult: 'A listagem é filtrada na mesma página conforme a busca. Não há métricas de desempenho publicadas.'
                },
                highlights: ['Empresas, profissionais e portfólios em um só lugar.', 'Referências para aulas e mentorias.', 'Conexão entre formação e mercado de jogos.']
            }
        }
    },
    en: {
        heroMediaAlt: 'Mercado de Bairro devlog thumbnail showing the neighborhood market', heroVideo: 'Watch the devlog', heroCaption: 'Mercado de Bairro — gameplay and development, devlog #01.', closeVideo: 'Close video',
        behindGameplay: 'Behind the gameplay', behindProject: 'Behind the project', caseProblem: 'Technical challenge', caseSolution: 'Solution', caseResult: 'Result', casePending: 'In preparation: documentation has not been published yet.', caseNote: 'Fields marked in preparation refer to documentation that has not been published.',
        description: 'João Ricardo, independent game developer working with Unity and C#. Gameplay, artificial intelligence and game systems. Explore my projects.',
        skipLink: 'Skip to content', navLabel: 'Main navigation', navProjects: 'Projects', navAbout: 'About', navTools: 'Tools', navBlog: 'Blog',
        languageLabel: 'Select language', contact: 'Let’s talk', profileRole: 'Game Developer | Gameplay Systems | Unity/C#',
        bio: 'I focus on the systems that make a game work: AI, combat, movement and interactions. I develop my own games with Unity and C#.',
        viewProjects: 'Explore my projects', heroContact: 'Get in touch', socialLabel: 'Professional profiles',
        toolsHeading: 'Tools I work with', toolCsharp: 'Programming', toolUnity: 'Gameplay & prototypes', toolBlender: '3D modeling',
        aiLabel: 'AI', toolAi: 'Research & creation', toolCodex: 'Development assistance', toolGit: 'Version control',
        featuredHeading: 'Selected projects', allGames: 'More games on itch.io',
        featuredAlt: 'Mercado de Bairro cover art: a Brazilian neighborhood market', exploreProject: 'Explore the game',
        originalGame: 'Original game / Simulation', featuredDescription: 'A first-person Brazilian neighborhood market simulator. Economy, stock and customers, one day at a time.',
        simulation: 'Simulation', myRole: 'My role', featuredRole: 'Development & gameplay systems', systemsLabel: 'Systems', featuredSystems: 'Economy, stock and customers', viewItch: 'View on itch.io',
        collectionHeading: 'More projects', romeCategory: 'Action & survival / Prototype', thirdPerson: 'Third person', openGame: 'View on itch.io',
        romeDescription: 'Ancient Rome, undead hordes and third-person combat. Developed with AI assistance.',
        arenaCategory: 'Gamified experience', arenaDescription: 'Study becomes a challenge. Missions, progression and competition between classes.',
        education: 'Education', openProject: 'Open project', details: 'Details',
        radarCategory: 'Tool & curation', radarDescription: 'Companies, professionals and portfolios to find your path in the games industry.', curation: 'Curation',
        otherProjects: 'Also here:', aboutHeading: 'About me', aboutIntro: 'I like turning ideas into playable experiences.',
        aboutOne: 'I have a degree in Systems Analysis and Development and a technical qualification in computing. I develop my own games with Unity and C# and have experience teaching technology.',
        aboutTwo: 'I like experimenting with mechanics and solving the technical problems that come up along the way. Mercado de Bairro and ROME OF THE DEAD reflect that. My interests span commercial games, serious games and experiences with a personality of their own.',
        blogDescription: 'Behind the scenes, experiments and what I learn making games.', openBlog: 'Visit the blog', closeDetails: 'Close details', accessLabel: 'Open',
        projects: {
            market: {
                title: 'Mercado de Bairro', category: 'Original game / Simulation',
                description: 'A first-person Brazilian neighborhood market simulator with economy, stock and customers.',
                role: 'Development & gameplay systems',
                highlights: ['Market economy and stock.', 'Customers and the daily store routine.', 'First-person interaction.']
            },
            rome: {
                title: 'ROME OF THE DEAD', category: 'Action & survival / Prototype',
                description: 'Third-person action and survival in an ancient Rome overrun by the undead. A prototype exploring game development with artificial intelligence tools.',
                role: 'Independent development with AI assistance',
                highlights: ['Combat against undead hordes.', 'Special creatures and bosses.', 'Prototyping systems, combat and environments with AI.']
            },
            arena: {
                title: 'Arena SAEP', category: 'Gamified experience',
                description: 'A platform that turns SAEP exam review into challenges with physical codes, progression and rankings between students and classes.',
                role: 'Game systems, product design and development',
                technical: {
                    caseProblem: 'Resume a challenge while preserving lives, errors and participation progress.',
                    caseSolution: 'restoreParticipationState rebuilds state and validates lives, penalties and progress with Number.isFinite.',
                    caseResult: 'Participation data is restored in the resume flow. Usage metrics have not been published.'
                },
                highlights: ['Physical-code challenges and progression.', 'Rankings, scoring and classroom competition.', 'Student performance tracking.']
            },
            radar: {
                title: 'Radar GameDev', category: 'Tool & curation',
                description: 'Game industry curation that helps students discover professional references and build portfolios with a clearer direction.',
                role: 'Product design, curation and development',
                technical: {
                    caseProblem: 'Find references by section, category, text and tags.',
                    caseSolution: 'getFilteredResources combines filters; matchesQuery searches titles, descriptions and metadata using normalized text.',
                    caseResult: 'The list is filtered on the same page as the visitor searches. No performance metrics have been published.'
                },
                highlights: ['Companies, professionals and portfolios in one place.', 'References for classes and mentoring.', 'Connecting education with the games industry.']
            }
        }
    }
};
const PROJECTS = {
    market: { url: 'https://joaosantos-dev.itch.io/mercadodebairro', image: 'assets/images/mercado-de-bairro/banner.webp', external: true },
    rome: { url: 'https://joaosantos-dev.itch.io/rome-the-dead', image: 'assets/images/rome-of-the-dead/capsule.svg', external: true },
    arena: { url: 'saep/', image: 'assets/images/arena-saep/wallpaper.webp' },
    radar: { url: 'radar/', image: 'assets/images/Radar Gamedev/Wallpaper.webp' }
};
const dialog = document.getElementById('projectDialog');
let language = getLanguage();
let activeProject = null;
let dialogTrigger = null;

function renderLanguage() {
    language = getLanguage();
    const copy = COPY[language];
    applyTranslations(copy);
    updateMetadata({ title: 'João Ricardo | Game Developer · Unity / C#', description: copy.description });
    document.querySelectorAll('[data-project-access]').forEach((link) => {
        link.setAttribute('aria-label', `${copy.accessLabel} ${copy.projects[link.dataset.projectAccess].title}`);
    });
    document.querySelectorAll('[data-project-details]').forEach((button) => {
        const label = button.dataset.projectDetails === 'market' ? copy.behindGameplay : copy.details;
        button.setAttribute('aria-label', `${label}: ${copy.projects[button.dataset.projectDetails].title}`);
    });
    if (activeProject) fillProjectDialog(activeProject);
}

function fillProjectDialog(projectId) {
    const project = COPY[language].projects[projectId];
    const assets = PROJECTS[projectId];
    const copy = COPY[language];
    document.getElementById('caseNote').hidden = Boolean(project.technical);
    document.getElementById('caseHeading').textContent = ['market', 'rome'].includes(projectId) ? copy.behindGameplay : copy.behindProject;
    document.getElementById('dialogCaseStudy').replaceChildren(...['caseProblem', 'caseSolution', 'caseResult'].map((key) => {
        const row = document.createElement('div');
        const label = document.createElement('dt');
        label.textContent = copy[key];
        const text = document.createElement('dd');
        text.textContent = project.technical?.[key] || copy.casePending;
        row.append(label, text);
        return row;
    }));
    document.getElementById('dialogImage').src = assets.image;
    document.getElementById('dialogImage').alt = project.title;
    document.getElementById('dialogCategory').textContent = project.category;
    document.getElementById('dialogTitle').textContent = project.title;
    document.getElementById('dialogDescription').textContent = project.description;
    document.getElementById('dialogRole').textContent = project.role;
    const access = document.getElementById('dialogAccess');
    access.href = assets.url;
    if (assets.external) {
        access.target = '_blank';
        access.rel = 'noopener noreferrer';
    } else {
        access.removeAttribute('target');
        access.removeAttribute('rel');
    }
    document.getElementById('dialogHighlights').replaceChildren(...project.highlights.map((text) => {
        const item = document.createElement('li');
        item.textContent = text;
        return item;
    }));
}

document.querySelectorAll('[data-project-details]').forEach((button) => {
    button.addEventListener('click', () => {
        activeProject = button.dataset.projectDetails;
        dialogTrigger = button;
        fillProjectDialog(activeProject);
        dialog.showModal();
    });
});
document.querySelector('[data-dialog-close]').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
    const bounds = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
});
dialog.addEventListener('close', () => {
    activeProject = null;
    dialogTrigger?.focus({ preventScroll: true });
});

// The real devlog is loaded only after an explicit visitor action.
const videoTrigger = document.querySelector('[data-video-trigger]');
const videoSlot = document.querySelector('[data-video-slot]');
const videoClose = document.querySelector('[data-video-close]');
videoTrigger.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/OXkWWwrN_L4?autoplay=1&rel=0';
    frame.title = 'Mercado de Bairro — Devlog #01';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture';
    frame.allowFullscreen = true;
    videoSlot.replaceChildren(frame);
    videoTrigger.hidden = true;
    videoSlot.hidden = false;
    videoClose.hidden = false;
    videoClose.focus({ preventScroll: true });
});
videoClose.addEventListener('click', () => {
    videoSlot.replaceChildren();
    videoSlot.hidden = true;
    videoClose.hidden = true;
    videoTrigger.hidden = false;
    videoTrigger.focus({ preventScroll: true });
});
onLanguageChange(renderLanguage);
renderLanguage();
