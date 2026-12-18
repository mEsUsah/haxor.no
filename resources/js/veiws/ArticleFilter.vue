<template>
    <!-- The subject/language icon is drawn by ::before, the selected dot by ::after -->
    <input type="checkbox"
        :data-filter="name"
        :data-subject="name"
        class="m-0 h-fit w-fit cursor-pointer appearance-none bg-none
            before:mb-[3px] before:block before:size-[30px] before:rounded-full before:border before:border-ink before:bg-chip before:bg-(image:--subject-icon) before:bg-(position:--subject-icon-position) before:bg-(size:--subject-icon-size) before:bg-no-repeat before:content-['']
            after:mx-auto after:block after:size-1.5 after:rounded-full after:border after:border-ink after:bg-transparent after:transition-colors after:duration-300 after:content-[''] checked:after:bg-ink"
        :checked="selected"
        @change="$emit('change', name)"
        :aria-label="(selected ? 'Deselect ' : 'Select ') + (subject ? subject : (language == 'nb' ? 'Norwegian' : 'English')) + ' filter'"
    ></input>
</template>
<script lang="ts">
import { defineComponent } from 'vue';

export default defineComponent({
    props: {
        subject: {
            type: String,
            required: false
        },
        language: {
            type: String,
            required: false
        },
        name: {
            type: String,
            required: true
        },
        selected: {
            type: Boolean,
            required: false,
            default: false
        }
    },
    emits: {
        change: (name: string) => typeof name === 'string',
    },
});
</script>
