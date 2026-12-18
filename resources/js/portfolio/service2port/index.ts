// Quiz: name the port number of a network service.
// Markup: templates/components/portfolio/service2port.twig.

// The element with this id; the quiz cannot run without it.
function byId<T extends HTMLElement>(id: string, type: new () => T): T {
    const element = document.getElementById(id);
    if (!(element instanceof type)) {
        throw new Error(`service2port: #${id} is missing`);
    }
    return element;
}

const userInput = byId("service2port__input", HTMLInputElement);
const assignmentText = byId("service2port__address", HTMLElement);
const assingmentHint = byId("service2port__hint", HTMLElement);
const checkButton = byId("service2port__checkbutton", HTMLElement);
const attemptsDisplay = byId("service2port__notications--attempts", HTMLElement);
const scoreDisplay = byId("service2port__notications--score", HTMLElement);
const streakDisplay = byId("service2port__notications--streak", HTMLElement);

interface Service {
    name: string;
    port: string;
}

const services: Service[] = [
    {
        name: "HTTP",
        port: "80",
    },
    {
        name: "HTTPS",
        port: "443",
    },
    {
        name: "FTP-Data",
        port: "20",
    },
    {
        name: "FTP-Control",
        port: "21",
    },
    {
        name: "SSH",
        port: "22",
    },
    {
        name: "Telnet",
        port: "23",
    },
    {
        name: "SMTP",
        port: "25",
    },
    {
        name: "TACACS+",
        port: "59",
    },
    {
        name: "DNS",
        port: "53",
    },
    {
        name: "DHCP-Client",
        port: "68",
    },
    {
        name: "DHCP-Server",
        port: "67",
    },
    {
        name: "TFTP",
        port: "69",
    },
    {
        name: "POP3",
        port: "110",
    },
    {
        name: "IMAP",
        port: "143",
    },
    {
        name: "SNMP",
        port: "161",
    },
    {
        name: "NTP",
        port: "123",
    },
    {
        name: "Syslog",
        port: "514",
    },
    {
        name: "RADIUS Authentication",
        port: "1812",
    },
    {
        name: "RADIUS Accounting",
        port: "1813",
    },
];

let assignment: Service | undefined;
let attempts = 0;
let score = 0;
let streak = 0;


function generateAssignment(): void {
    assignment = services[Math.floor(Math.random() * services.length)];
    assignmentText.innerText = assignment?.name ?? "";
    assingmentHint.innerText = assignment?.port ?? "";
}

function gradeAnswer(): boolean {
    const userInputReading = userInput.value;
    attempts++;
    if (userInputReading === assignment?.port) {
        score++;
        streak++;
        return true;
    } else {
        streak = 0;
        return false;
    }
}

function checkAnswer(): void {
    if (gradeAnswer()) {
        generateAssignment();
        displayCorrect();
        userInput.value = "";
    } else {
        displayError();
    }
    attemptsDisplay.innerText = String(attempts);
    scoreDisplay.innerText = String(score);
    streakDisplay.innerText = String(streak);
}

function displayCorrect(): void {
    userInput.classList.add("correct");
    setTimeout(() => {
        userInput.classList.remove("correct");
    }, 150);
}

function displayError(): void {
    userInput.classList.add("error");
    setTimeout(() => {
        userInput.classList.remove("error");
    }, 1000);

    assingmentHint.classList.add("active");
    setTimeout(() => {
        assingmentHint.classList.remove("active");
    }, 1000);
}

generateAssignment();


/*-------Events------- */
checkButton.addEventListener('click', () => {
    checkAnswer();
});

window.addEventListener('keydown', (event) => {
    if (event.key == "Enter") {
        checkAnswer();
    }
});
