const OWNER_NAME = 'Nicole Michielin';
const DESKTOP_QUERY = window.matchMedia('(width >= 1024px)');
const MAX_MESSAGE_LENGTH = 300;

const VALID_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ILLEGAL_EMAIL_CHARACTERS = /[^a-zA-Z0-9@._-]/;
// Same rule as the email, but whitespace is allowed so users can write sentences.
const ILLEGAL_MESSAGE_CHARACTERS = /[^a-zA-Z0-9@._\-\s]/;

const FALLBACK = {
    name: 'Untitled project',
    shortDescription: 'Click to find out more.',
    longDescription: 'A full description of this project is coming soon.',
    cardImage: './images/card_placeholder_bg.webp',
    spotlightImage: './images/spotlight_placeholder_bg.webp',
    bio: 'More about me coming soon.'
};

let aboutMeData = {};
let projectsData = [];

/* ---------- Helpers ---------- */

async function fetchJson(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Could not load ${url} (status ${response.status})`);
    }
    return response.json();
}

// Image paths in the data start with "../", but index.html sits next to the images folder.
function resolveImagePath(path, fallback) {
    return path ? path.replace(/^\.\.\//, './') : fallback;
}

function createElement(tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
}

function setBackground(element, imagePath) {
    element.style.backgroundImage = `url("${imagePath}")`;
    element.style.backgroundPosition = 'center';
    element.style.backgroundSize = 'cover';
    element.style.backgroundRepeat = 'no-repeat';
}

/* ---------- Header ---------- */

function renderHeader() {
    document.querySelector('header h1').textContent = OWNER_NAME;
}

/* ---------- About Me ---------- */

function renderAboutMe() {
    const bio = createElement('p', aboutMeData.aboutMe || FALLBACK.bio);

    const headshotContainer = document.createElement('div');
    headshotContainer.classList.add('headshotContainer');

    const headshot = document.createElement('img');
    headshot.src = resolveImagePath(aboutMeData.headshot, FALLBACK.cardImage);
    headshot.alt = 'Portrait photo';
    headshotContainer.append(headshot);

    document.querySelector('#aboutMe').replaceChildren(bio, headshotContainer);
}

/* ---------- Projects ---------- */

function createProjectCard(project) {
    const card = document.createElement('div');
    card.classList.add('projectCard');
    card.id = project.project_id;
    setBackground(card, resolveImagePath(project.card_image, FALLBACK.cardImage));

    card.append(
        createElement('h4', project.project_name || FALLBACK.name),
        createElement('p', project.short_description || FALLBACK.shortDescription)
    );
    return card;
}

function renderProjectCards() {
    const fragment = document.createDocumentFragment();
    projectsData.forEach((project) => fragment.append(createProjectCard(project)));
    document.querySelector('#projectList').replaceChildren(fragment);
}

function updateSpotlight(project) {
    const spotlight = document.querySelector('#projectSpotlight');
    setBackground(spotlight, resolveImagePath(project.spotlight_image, FALLBACK.spotlightImage));

    const content = [
        createElement('h3', project.project_name || FALLBACK.name),
        createElement('p', project.long_description || project.short_description || FALLBACK.longDescription)
    ];

    // Without a url there is nowhere to go, so the link is left out.
    if (project.url) {
        const link = createElement('a', 'Click here to see more...');
        link.href = project.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        content.push(link);
    }

    document.querySelector('#spotlightTitles').replaceChildren(...content);
}

function handleProjectClick(event) {
    const card = event.target.closest('.projectCard');
    if (!card) return;

    const project = projectsData.find(({ project_id }) => project_id === card.id);
    if (project) updateSpotlight(project);
}

// direction: -1 for the previous card, 1 for the next one
function scrollProjects(direction) {
    const projectList = document.querySelector('#projectList');
    const card = projectList.querySelector('.projectCard');
    if (!card) return;

    const gap = parseFloat(getComputedStyle(projectList).gap) || 0;

    if (DESKTOP_QUERY.matches) {
        projectList.scrollBy({ top: direction * (card.offsetHeight + gap), behavior: 'smooth' });
    } else {
        projectList.scrollBy({ left: direction * (card.offsetWidth + gap), behavior: 'smooth' });
    }
}

/* ---------- Contact form ---------- */

function getEmailError(email) {
    if (!email) return 'Please enter your email address.';
    if (ILLEGAL_EMAIL_CHARACTERS.test(email)) {
        return 'Your email contains invalid characters. Use only letters, numbers and @ . _ -';
    }
    if (!VALID_EMAIL.test(email)) {
        return 'Please enter a valid email address, like name@example.com.';
    }
    return '';
}

function getMessageError(message) {
    if (!message.trim()) return 'Please enter a message.';
    if (ILLEGAL_MESSAGE_CHARACTERS.test(message)) {
        return 'Your message contains special characters. Use only letters, numbers, spaces and @ . _ -';
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
        return `Your message is too long. Please shorten it to ${MAX_MESSAGE_LENGTH} characters or fewer.`;
    }
    return '';
}

function updateCharacterCount() {
    const { length } = document.querySelector('#contactMessage').value;
    const counter = document.querySelector('#charactersLeft');
    counter.textContent = `Characters: ${length}/${MAX_MESSAGE_LENGTH}`;
    counter.style.color = length > MAX_MESSAGE_LENGTH ? 'var(--error)' : '';
}

function handleFormSubmit(event) {
    event.preventDefault();

    const emailError = getEmailError(document.querySelector('#contactEmail').value.trim());
    const messageError = getMessageError(document.querySelector('#contactMessage').value);

    document.querySelector('#emailError').textContent = emailError;
    document.querySelector('#messageError').textContent = messageError;

    if (!emailError && !messageError) {
        alert('Form validation passed!');
    }
}

/* ---------- Start up ---------- */

function addListeners() {
    document.querySelector('#projectList').addEventListener('click', handleProjectClick);
    document.querySelector('.arrow-left').addEventListener('click', () => scrollProjects(-1));
    document.querySelector('.arrow-right').addEventListener('click', () => scrollProjects(1));
    document.querySelector('#contactMessage').addEventListener('input', updateCharacterCount);
    document.querySelector('#formSection').addEventListener('submit', handleFormSubmit);
}

async function loadAboutMe() {
    try {
        aboutMeData = await fetchJson('./data/aboutMeData.json');
    } catch (error) {
        console.error(error);
    }
    renderAboutMe();
}

async function loadProjects() {
    try {
        projectsData = await fetchJson('./data/projectsData.json');
        renderProjectCards();
        if (projectsData.length > 0) updateSpotlight(projectsData[0]);
    } catch (error) {
        console.error(error);
        document.querySelector('#spotlightTitles').textContent = 'Projects could not be loaded. Please try again later.';
    }
}

addListeners();
renderHeader();
updateCharacterCount();
loadAboutMe();
loadProjects();
