import { createApp, defineComponent } from 'vue';
import axios from 'axios';

// A TryHackMe user as /actions/haxor/thm returns it.
export interface ThmUser {
    username: string;
    country: string;
    points: number;
    avatar: string;
}

// The endpoint really spells it "contries".
export interface ThmResponse {
    scoreboard: ThmUser[];
    contries: string[];
}

interface ThmData {
    scoreboard: ThmUser[];
    countries: string[];
    checkedCountries: string[] | null;
    loaded: boolean;
    // The request failed: the template shows a message instead of the spinner.
    failed: boolean;
}

// The template is in the page: templates/components/contentBlocks/thmScoreboard.twig.
const ThmScoreboard = defineComponent({
    delimiters: ['[[', ']]'],
    data(): ThmData {
        return {
            scoreboard: [],
            countries: [],
            checkedCountries: null,
            loaded: false,
            failed: false,
        };
    },
    mounted() {
        this.getScoreboard();
    },
    methods: {
        myAccount(username: string): boolean {
            if (username == "mEsUsah") {
                return true;
            }
            return false;
        },
        makeReadableScore(score: number): string {
            const scoreString = score.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
            return scoreString;
        },
        getScoreboard(): void {
            axios.get<ThmResponse>("/actions/haxor/thm")
                .then((response) => {
                    this.scoreboard = response.data.scoreboard;
                    this.countries = response.data.contries;
                    this.checkedCountries = response.data.contries;
                    this.loaded = true;
                })
                .catch((e: unknown) => {
                    console.log(e);
                    this.failed = true;
                });
        },
    },
    computed: {
        filterCountries(): ThmUser[] {
            const filteredScores: ThmUser[] = [];
            this.scoreboard.forEach((score) => {
                (this.checkedCountries ?? []).forEach((country) => {
                    if (country == score.country) {
                        filteredScores.push(score);
                    }
                });
            });
            return filteredScores.slice(0, 100);
        },
    },
});

export default {
    _mountpoint: document.querySelector('[data-thm-vue]'),
    init(): void {
        if (!this._mountpoint) {
            return;
        }

        const app = createApp(ThmScoreboard);

        app.mount(this._mountpoint);
    },
};
