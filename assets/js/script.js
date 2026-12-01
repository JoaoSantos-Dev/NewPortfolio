import { applyTranslations, getLanguage, onLanguageChange, SHARED_KEYS, updateMetadata } from './site.js';

// Portuguese lives only in index.html: edit the texts there.
// This file holds the English version. Each key matches a data-i18n (or data-i18n-alt / data-i18n-label) in index.html.
const EN = {
        title: 'João Ricardo, game developer and teacher',
        description: 'I make games in Unity and teach people to make their own. Course, the Dever GameDev channel, Radar GameDev and my games.',
        avatarAlt: 'Photo of João Ricardo',
        role: 'Game developer and teacher',
        intro: 'I make games in Unity and teach people to make their own. I’m a teacher in Florianópolis, Brazil, and I run the Dever GameDev channel. My course and channel are in Portuguese.',
        socialLabel: 'Profiles', linksHeading: 'My products and links',
        courseTitle: 'AI for GameDev', courseText: 'Create and publish your game from scratch',
        youtubeTitle: 'Dever GameDev', youtubeText: 'My YouTube channel about game dev',
        radarText: 'Find your career path in games',
        marketText: 'My game, in development',
        itchTitle: 'My Games', itchText: 'Play or download, and they’re free... (go on, go on...)',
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
        aboutTwo: 'I taught robotics at SESI for five years and programming at SENAI. Today I live in Florianópolis, where I teach in the Systems Development and Digital Game Programming technical programs.',
        aboutThree: 'I use Unity, C#, Blender and Git every day, and I write about what I learn', aboutBlog: 'on the blog'
};

// The Portuguese page as written in index.html, read once so switching back to PT restores it.
function readPortuguese() {
    const copy = {
        title: document.title,
        description: document.querySelector('meta[name="description"]')?.content
    };
    const read = (attribute, value) => document.querySelectorAll(`[${attribute}]`).forEach((element) => {
        const name = element.getAttribute(attribute);
        if (!SHARED_KEYS.has(name)) copy[name] = value(element);
    });
    read('data-i18n', (element) => element.textContent.replace(/\s+/g, ' ').trim());
    read('data-i18n-alt', (element) => element.getAttribute('alt'));
    read('data-i18n-label', (element) => element.getAttribute('aria-label'));
    return copy;
}
const PT = readPortuguese();

function render() {
    const copy = getLanguage() === 'en' ? EN : PT;
    applyTranslations(copy);
    updateMetadata({ title: copy.title, description: copy.description });
}
onLanguageChange(render);
render();
