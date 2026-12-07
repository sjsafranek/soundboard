import {Events, WML} from "@wailsio/runtime";
import {FileService} from "../bindings/changeme";

// Wire up data-wml-openURL links (logos + footer "Docs" link) once the DOM is ready.
WML.Enable();

const toastLabelElement = document.getElementById('toast-label');
const toastMessageElement = document.getElementById('toast-message');
const timeElement = document.getElementById('time');
const titleNameElement = document.querySelector('.title-name');
const toastElement = document.getElementById('toast');
let toastTimer;

// Show the actual Wails version this project was generated against.
document.getElementById('version').innerText = "v3.0.0";

// Pop the toast with the message Go returned, then auto-dismiss it.
function showToast(title, message) {
    toastLabelElement.innerText = title;
    toastMessageElement.innerText = message;
    toastElement.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastElement.classList.remove('is-visible'), 4000);
}

Events.On('time', (time) => {
    // The full RFC1123 stamp is too wide for the footer on a phone, so on narrow
    // screens (matching the CSS breakpoint) we show just the clock time.
    const full = time.data;
    const compact = (full.match(/\d{1,2}:\d{2}:\d{2}/) || [full])[0];
    timeElement.innerText = window.matchMedia('(max-width: 640px)').matches ? compact : full;
});

window.doFileUpload = async () => {
    try {
        const fileContent = await FileService.UploadFile();
        if (fileContent) {
            showToast('Success', 'Uploaded file');
        }
    } catch (err) {
        showToast('Error', err.message);
    }
    await refreshFileList();
}

window.refreshFileList = async() => {
    try {
        const files = await FileService.GetFiles();
        const container = document.getElementById('file-list');
        container.replaceChildren();
        for(let i=0; i<files.length; i++) {
            let row = makeFileListElement(files[i]);
            container.appendChild(row);
        }
    } catch (err) {
        showToast('Error', err.message);
    }
}

const playIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-play" viewBox="0 0 16 16">
  <path d="M10.804 8 5 4.633v6.734zm.792-.696a.802.802 0 0 1 0 1.392l-6.363 3.692C4.713 12.69 4 12.345 4 11.692V4.308c0-.653.713-.998 1.233-.696z"/>
</svg>`;

const pauseIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-pause" viewBox="0 0 16 16">
  <path d="M6 3.5a.5.5 0 0 1 .5.5v8a.5.5 0 0 1-1 0V4a.5.5 0 0 1 .5-.5m4 0a.5.5 0 0 1 .5.5v8a.5.5 0 0 1-1 0V4a.5.5 0 0 1 .5-.5"/>
</svg>`;

function makeFileListElement(filename) {
    const div = document.createElement("div");
    
    // 1. Create the button
    const btn = document.createElement("button");
    btn.innerHTML = playIcon + pauseIcon;
    btn.classList.add("btn", "btn-play");

    // 2. Attach the event listener before or after appending
    btn.addEventListener("click", async () => {
        // Handle pause audio
        if (btn.classList.contains('btn-pause')) {
            btn.classList.remove("btn-pause");
            btn.classList.add("btn-play");
            window.audio.pause();
            return;
        }

        // Handle play audio
        try {
            btn.classList.remove("btn-play");
            btn.classList.add("btn-pause");

            // Get file as base64
            const content = await FileService.GetFile(filename);

            // Fetch the data URI to easily convert it into a Blob
            const response = await fetch(content);
            const blob = await response.blob();
            const objectUrl = URL.createObjectURL(blob);

            // Play audio
            window.audio && window.audio.pause();
            window.audio = new Audio(objectUrl);
            window.audio.play();

            // Display filename
            showToast('Playing', filename);
        } catch (err) {
            showToast('Error', err.message);
        }
    });
    div.appendChild(btn);

    const textNode = document.createTextNode(filename);
    div.appendChild(textNode);

    return div;
}

await refreshFileList();