// Completed lesson tasks, kept in localStorage: lesson id → chapter id → task id → completed.
type LessonStatus = Record<string, Record<string, Record<string, boolean>>>;

const STORAGE_KEY = "lessonStatus";

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

const isRecordOf = <T>(value: unknown, isItem: (item: unknown) => item is T): value is Record<string, T> =>
    isRecord(value) && Object.values(value).every(isItem);

const isTasks = (value: unknown): value is Record<string, boolean> =>
    isRecordOf(value, (completed): completed is boolean => typeof completed === "boolean");

const isChapters = (value: unknown): value is Record<string, Record<string, boolean>> => isRecordOf(value, isTasks);

const isLessonStatus = (value: unknown): value is LessonStatus => isRecordOf(value, isChapters);

function readLessonStatus(): LessonStatus {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    return isLessonStatus(stored) ? stored : {};
}

const countCompleted = (tasks: Record<string, boolean>): number => Object.values(tasks).filter(Boolean).length;

export default {
    _lessonTaskDoneButtons  : document.querySelectorAll<HTMLElement>("[data-lesson-task-done]"),
    _lessonTaskAnswerButtons: document.querySelectorAll<HTMLElement>("[data-lesson-task-answer-button]"),
    _lessonTaskDoneWrapper  : document.querySelectorAll<HTMLElement>("[data-lesson-task]"),
    _lessonProgress         : document.querySelector<HTMLElement>("[data-lesson-progress]"),
    _chapters               : document.querySelectorAll<HTMLElement>("[data-chapter-target]"),
    _lessonModuleId         : document.querySelectorAll<HTMLElement>("[data-lesson-module-id]"),
    _lessonModuleTasks      : document.querySelectorAll<HTMLElement>("[data-lesson-module-tasks]"),
    _lessonID               : "",
    _nrOfTasksInLesson      : 0,

    init(): void {
        // Get site language
        const siteLanguage = document.querySelector("[data-site-language]")?.getAttribute("data-site-language");
        let taskCompleteText = "";
        if (siteLanguage == "nb") {
            taskCompleteText = "Fullført";
        }
        if (siteLanguage == "en") {
            taskCompleteText = "Completed";
        }

        // Get lessonStatus object from localstorage
        const localstorageLessonStatus = readLessonStatus();

        // The status of one chapter of a lesson, created if it is not there yet.
        function chapterStatus(lessonID: string, chapterID: string): Record<string, boolean> {
            return (localstorageLessonStatus[lessonID] ??= {})[chapterID] ??= {};
        }

        function getLessonTasksCompleted(lessonID: string): number {
            // Get all COMPLETED tasks in lesson
            let nrOfTasksCompleted = 0;
            for (const tasks of Object.values(localstorageLessonStatus[lessonID] ?? {})) {
                nrOfTasksCompleted += countCompleted(tasks);
            }
            return nrOfTasksCompleted;
        }

        function updateButtonText(element: Element): void {
            const sendInAnswerButton = element.querySelector("[data-lesson-task-answer-button]");
            const taskDoneButton = element.querySelector("[data-lesson-task-done]");
            if (sendInAnswerButton) {
                sendInAnswerButton.innerHTML = taskCompleteText;
            }
            if (taskDoneButton) {
                taskDoneButton.innerHTML = taskCompleteText;
            }
        }

        // Code to be executed in lesson module listing
        if (this._lessonModuleId.length && this._lessonModuleTasks.length) {
            this._lessonModuleId.forEach((lesson) => {
                const lessonID = lesson.getAttribute("data-lesson-module-id") ?? "";
                const lessonTasks = Number(lesson.getAttribute("data-lesson-module-tasks"));
                if (localstorageLessonStatus[lessonID]) {
                    const nrOfTasksCompleted = getLessonTasksCompleted(lessonID);
                    const lessonProgressPercentage = (nrOfTasksCompleted / lessonTasks) * 100;
                    // Sett lesson progress bar
                    lesson.style.height = lessonProgressPercentage + "%";
                }
            });
        }

        // Code to be executed inside a lesson module
        const progressBar = this._lessonProgress;
        if (progressBar) {
            if (this._lessonTaskDoneWrapper) {
                this._lessonTaskDoneWrapper.forEach((element) => {
                    const lessonID =  element.getAttribute("data-lesson-id") ?? "";
                    const chapterID = element.getAttribute("data-lesson-ch") ?? "";
                    const taskID =    element.getAttribute("data-lesson-t") ?? "";

                    if (this._lessonID == "") {
                        this._lessonID = lessonID;
                    }

                    // Prapare lesson status object for data, and add complete class to each completed task
                    if (chapterStatus(lessonID, chapterID)[taskID] == true) {
                        element.classList.add("complete");
                        updateButtonText(element);
                    }

                    // Update nr tasks
                    this._nrOfTasksInLesson++;
                });
            }

            const nrOfTasksInLesson = this._nrOfTasksInLesson;

            const updateLessonProgress = (lessonID: string): void => {
                const nrOfTasksCompleted = getLessonTasksCompleted(lessonID);
                // Sett lesson progress bar
                progressBar.style.height = ((nrOfTasksCompleted / nrOfTasksInLesson) * 100) + "%";
            };

            function updateChapterProgress(lessonID: string, chapterID: string): void {
                // Get all COMPLETED tasks in chapter
                const nrOfTasksCompleted = countCompleted(localstorageLessonStatus[lessonID]?.[chapterID] ?? {});

                // Get number of tasks in chapter
                const querystring = "[data-lesson-id='" + lessonID + "'][data-lesson-ch='" + chapterID + "']";
                const numberOfTasksInChapter = document.querySelectorAll(querystring).length;

                // Set chapter progress bar (chapters without tasks have none)
                const chapterProgressbar = document.querySelector<HTMLElement>("[data-chapter-target='" + chapterID + "'] [data-chapter-progress]");
                if (chapterProgressbar) {
                    chapterProgressbar.style.height = (nrOfTasksCompleted / numberOfTasksInChapter) * 100 + "%";
                }
            }

            // Mark a task completed in the status object and localstorage, and update the progress bars
            function complete(taskWrapper: Element, lessonID: string, chapterID: string, taskID: string): void {
                taskWrapper.classList.add("complete");
                updateButtonText(taskWrapper);

                chapterStatus(lessonID, chapterID)[taskID] = true;
                localStorage.setItem(STORAGE_KEY, JSON.stringify(localstorageLessonStatus));

                updateLessonProgress(lessonID);
                updateChapterProgress(lessonID, chapterID);
            }

            // Update lesson progress bar when page loads
            updateLessonProgress(this._lessonID);

            // Upadate lesson chapter progress bar when page loads
            if (this._chapters) {
                this._chapters.forEach((chapter) => {
                    const chapterID = chapter.getAttribute("data-chapter-target") ?? "";
                    if (Number(chapterID) > 0) { //skip chapter 0 (Intro)
                        updateChapterProgress(this._lessonID, chapterID);
                    }
                });
            }

            // Lesson task done buttons
            if (this._lessonTaskDoneButtons) {
                this._lessonTaskDoneButtons.forEach((element) => {
                    element.addEventListener("click", () => {
                        const taskWrapper = element.parentElement;
                        if (!taskWrapper) {
                            return;
                        }
                        const lessonID =  taskWrapper.getAttribute("data-lesson-id") ?? "";
                        const chapterID = taskWrapper.getAttribute("data-lesson-ch") ?? "";
                        const taskID =    taskWrapper.getAttribute("data-lesson-t") ?? "";

                        if (!taskWrapper.classList.contains("complete")) {
                            complete(taskWrapper, lessonID, chapterID, taskID);
                        }
                    });
                });
            }
            // Lesson task answer buttons
            if (this._lessonTaskAnswerButtons) {
                this._lessonTaskAnswerButtons.forEach((element) => {
                    element.addEventListener("click", () => {
                        const taskWrapper = element.parentElement?.parentElement;
                        if (!taskWrapper) {
                            return;
                        }
                        const lessonID =        taskWrapper.getAttribute("data-lesson-id") ?? "";
                        const chapterID =       taskWrapper.getAttribute("data-lesson-ch") ?? "";
                        const taskID =          taskWrapper.getAttribute("data-lesson-t") ?? "";
                        const controllerUrl =   (taskWrapper.querySelector("form")?.getAttribute("baseUrl") ?? "") + "actions/haxor/lessons/check-answer";
                        const taskAnswer = taskWrapper.querySelector<HTMLInputElement>("[data-lesson-task-answer]")?.value ?? "";

                        // encodeURI leaves "&", "#", "+" and "?" in the answer unescaped
                        // (see the skipped test in tests/js/components/lessonTasks.test.ts).
                        const ajaxUrl = encodeURI(controllerUrl + "?le=" + lessonID + "&ch=" + chapterID + "&t=" + taskID + "&a=" + taskAnswer);

                        if (!taskWrapper.classList.contains("complete")) {
                            const xhttp = new XMLHttpRequest();
                            xhttp.onload = () => {
                                if (xhttp.status == 200 && xhttp.responseText == "correct") {
                                    complete(taskWrapper, lessonID, chapterID, taskID);
                                } else {
                                    element.classList.add("wrong");
                                    setTimeout(() => element.classList.remove("wrong"), 1000);
                                }
                            };
                            xhttp.open("GET", ajaxUrl);
                            xhttp.send();
                        }
                    });
                });
            }
        }
    },
};
