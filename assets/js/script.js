import { applyTranslations, getLanguage, onLanguageChange, updateMetadata } from './site.js';

// Home copy. Portuguese is also written in index.html so the page works without JavaScript.
const COPY = {
    pt: {
        title: 'João Ricardo, desenvolvedor de jogos e professor',
        description: 'Faço jogos em Unity e ensino gente a fazer os seus. Curso, canal Dever GameDev, Radar GameDev e meus jogos.',
        avatarAlt: 'Foto de João Ricardo',
        role: 'Desenvolvedor de jogos e professor',
        intro: 'Faço jogos em Unity e ensino a galera a fazer os seus. Sou professor em Florianópolis e mantenho o canal Dever GameDev.',
        socialLabel: 'Redes', linksHeading: 'Meus produtos e links',
        courseTitle: 'Curso Dever GameDev', courseText: 'Aprenda a criar seus jogos',
        youtubeTitle: 'Canal no YouTube', youtubeText: 'Vídeos sobre fazer jogos',
        radarText: 'Gratuito, para achar seu caminho nos games',
        marketText: 'Meu jogo, em desenvolvimento',
        itchTitle: 'Jogos no itch.io', itchText: 'Para jogar ou baixar',
        soonTitle: 'Em breve', soonText: 'Curso de divulgação e asset packs para Unity',
        projectsHeading: 'Projetos',
        marketDescription: 'Um simulador de mercadinho brasileiro em primeira pessoa. Programei a economia, o estoque e o comportamento dos clientes.',
        romeDescription: 'Ação em terceira pessoa numa Roma antiga cheia de mortos-vivos. Um protótipo em que testei criar combate e ambientação com apoio de IA.',
        arenaDescription: 'Transforma a revisão para a prova do SAEP em desafio, com códigos físicos, progressão e ranking entre turmas.',
        radarDescription: 'Uma curadoria da indústria de jogos para estudantes encontrarem referências e montarem portfólios com mais direção.',
        examDescription: 'Simulado prático com ranking para as turmas de Programação de Jogos Digitais.',
        seeItch: 'Ver no itch.io', watchDevlog: 'Assistir ao devlog', openArena: 'Abrir a Arena', openRadar: 'Abrir o Radar', openExam: 'Ver o ranking',
        workHeading: 'Trabalhe comigo',
        studioText: 'Quero trabalhar em um estúdio de jogos. Programo gameplay e sistemas em Unity e C#, como economia, IA, combate e interação.',
        linkedinAction: 'Ver meu LinkedIn', emailAction: 'Enviar e-mail',
        talksText: 'Também dou aulas e palestras sobre desenvolvimento de jogos e carreira em games. Para combinar,', talksLink: 'me chama no WhatsApp',
        aboutHeading: 'Sobre mim',
        aboutOne: 'Sou catarinense. Comecei no técnico em informática integrado ao ensino médio do Instituto Federal Catarinense e continuei lá até me formar em Análise e Desenvolvimento de Sistemas. No caminho, fiz dois semestres de Design na Unoesc e passei dois anos como bolsista de pesquisa, criando um aplicativo que acompanhava a inflação da cesta básica.',
        aboutTwo: 'Dei aulas de robótica no SESI por cinco anos e de programação no SENAI. Hoje moro em Florianópolis, onde sou professor de Desenvolvimento de Sistemas, Programação de Jogos Digitais e Informática para Internet.',
        aboutThree: 'Uso Unity, C#, Blender e Git no dia a dia, e escrevo sobre o que aprendo', aboutBlog: 'no blog'
    },
    en: {
        title: 'João Ricardo, game developer and teacher',
        description: 'I make games in Unity and teach people to make their own. Course, the Dever GameDev channel, Radar GameDev and my games.',
        avatarAlt: 'Photo of João Ricardo',
        role: 'Game developer and teacher',
        intro: 'I make games in Unity and teach people to make their own. I’m a teacher in Florianópolis, Brazil, and I run the Dever GameDev channel.',
        socialLabel: 'Profiles', linksHeading: 'My products and links',
        courseTitle: 'Dever GameDev course', courseText: 'Learn to make your games (in Portuguese)',
        youtubeTitle: 'YouTube channel', youtubeText: 'Videos about making games (in Portuguese)',
        radarText: 'Free, to help you find your way into games',
        marketText: 'My game, in development',
        itchTitle: 'Games on itch.io', itchText: 'To play or download',
        soonTitle: 'Coming soon', soonText: 'A game promotion course and Unity asset packs',
        projectsHeading: 'Projects',
        marketDescription: 'A first-person Brazilian corner store simulator. I programmed the economy, the stock and how customers behave.',
        romeDescription: 'Third-person action in an ancient Rome full of the undead. A prototype where I tried building combat and environments with AI assistance.',
        arenaDescription: 'Turns exam review into a challenge, with physical codes, progression and rankings between classes.',
        radarDescription: 'A curated guide to the games industry that helps students find references and build portfolios with more direction.',
        examDescription: 'A hands-on mock exam with rankings for my Digital Game Programming classes.',
        seeItch: 'See it on itch.io', watchDevlog: 'Watch the devlog', openArena: 'Open Arena', openRadar: 'Open Radar', openExam: 'See the ranking',
        workHeading: 'Work with me',
        studioText: 'I want to work at a game studio. I program gameplay and systems in Unity and C#, such as economy, AI, combat and interaction.',
        linkedinAction: 'See my LinkedIn', emailAction: 'Send an email',
        talksText: 'I also give classes and talks about game development and careers in games. To set something up,', talksLink: 'message me on WhatsApp',
        aboutHeading: 'About me',
        aboutOne: 'I’m from Santa Catarina, in southern Brazil. I started with the computing technical program at Instituto Federal Catarinense, alongside high school, and stayed there until I graduated in Systems Analysis and Development. Along the way I studied Design at Unoesc for two semesters and spent two years as a research fellow, building an app that tracked inflation on the basic food basket.',
        aboutTwo: 'I taught robotics at SESI for five years and programming at SENAI. Today I live in Florianópolis, where I teach Systems Development, Digital Game Programming and Web Development.',
        aboutThree: 'I use Unity, C#, Blender and Git every day, and I write about what I learn', aboutBlog: 'on the blog'
    }
};

function render() {
    const copy = COPY[getLanguage()];
    applyTranslations(copy);
    updateMetadata({ title: copy.title, description: copy.description });
}
onLanguageChange(render);
render();
