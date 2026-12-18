// Quiz: convert between IPv4 prefix lengths and network masks.
// Markup: templates/components/portfolio/prefix2netmask.twig.

// The element with this id; the quiz cannot run without it.
function byId<T extends HTMLElement>(id: string, type: new () => T): T {
    const element = document.getElementById(id);
    if (!(element instanceof type)) {
        throw new Error(`prefix2netmask: #${id} is missing`);
    }
    return element;
}

const userInput = byId("prefix2netmask__input", HTMLInputElement);
const assignmentText = byId("prefix2netmask__address", HTMLElement);
const checkButton = byId("prefix2netmask__checkbutton", HTMLElement);
const difficultySelector = document.querySelectorAll<HTMLInputElement>('input[name="prefix2netmask__level"]');
const directionSelector = document.querySelectorAll<HTMLInputElement>('input[name="prefix2netmask__direction"]');
const attemptsDisplay = byId("prefix2netmask__notications--attempts", HTMLElement);
const scoreDisplay = byId("prefix2netmask__notications--score", HTMLElement);

// The last octet of a mask with 0-8 of its bits set.
const netmaskArray = [
    0,
    128,
    192,
    224,
    240,
    248,
    252,
    254,
    255,
];

// 0 = prefix → network mask, 1 = network mask → prefix.
type Direction = 0 | 1;

let attempts = 0;
let score = 0;
let prefixOutput = 0;
let addressOutput = "";
let netmask = "";
// 1, 2 or 3 octets of the mask are fully set (class A, B or C); 0 picks one at random.
let networkClass = 0;
let conversionDirection: Direction = 0;

const randomOctet = (): number => Math.round(Math.random() * 255);

function generatePrefixAndMask(networkClass: number): void {
    if (networkClass == 0) {
        networkClass = Math.ceil(Math.random() * 3);
    }
    const octetOne = randomOctet();
    const octetTwo = randomOctet();
    const octetThree = randomOctet();
    const octetFour = randomOctet();
    const prefix = Math.round(Math.random() * 6);

    prefixOutput = prefix + (8 * networkClass);

    if (prefixOutput >= 24) {
        netmask = "255.255.255." + netmaskArray[prefix];
    } else if (prefixOutput >= 16) {
        netmask = "255.255." + netmaskArray[prefix] + ".0";
    } else {
        netmask = "255." + netmaskArray[prefix] + ".0.0";
    }

    if (conversionDirection == 0) {
        addressOutput = "IP: " + octetOne + "." + octetTwo + "." + octetThree + "." + octetFour + "/" + prefixOutput;
    } else {
        addressOutput = "IP address: " + octetOne + "." + octetTwo + "." + octetThree + "." + octetFour + "\nNetwork mask: " + netmask;
    }
}

function generateAssignment(networkClass: number): void {
    generatePrefixAndMask(networkClass);
    assignmentText.innerText = addressOutput;
}

function gradeAnswer(): boolean {
    const userInputReading = userInput.value;
    // A prefix is compared as a number, so " 24" is right too.
    const correct = conversionDirection == 0
        ? userInputReading === netmask
        : Number(userInputReading) === prefixOutput;

    attempts++;
    if (correct) {
        score++;
    }
    return correct;
}

function checkAnswer(): void {
    if (gradeAnswer()) {
        generateAssignment(networkClass);
        displayCorrect();
        userInput.value = "";
    } else {
        displayError();
    }
    attemptsDisplay.innerText = String(attempts);
    scoreDisplay.innerText = String(score);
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
}

generateAssignment(0); // default value


/*-------Events------- */
checkButton.addEventListener('click', () => {
    checkAnswer();
});

difficultySelector.forEach((element) => {
    element.addEventListener("change", () => {
        if (element.checked == true) {
            networkClass = Number(element.value);
            generateAssignment(networkClass);
        }
    });
});

directionSelector.forEach((element) => {
    element.addEventListener("change", () => {
        if (element.checked == true) {
            conversionDirection = element.value === "1" ? 1 : 0;
            generateAssignment(networkClass);
        }
    });
});


window.addEventListener('keydown', (event) => {
    if (event.key == "Enter") {
        checkAnswer();
    }
});
