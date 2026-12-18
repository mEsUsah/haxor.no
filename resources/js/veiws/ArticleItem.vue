<template>
    <!-- Keep in sync with templates/components/parts/_article.twig -->
    <a :href="article.url" :data-subject="article.subject"
        class="group relative m-[10px_1%] w-full max-w-[310px] min-w-[220px] overflow-hidden rounded-[3px] bg-(--subject-color) text-center text-white no-underline shadow-[0_0_5px_rgba(0,0,0,0.15)]">
        <div data-article-image class="h-[210px] max-w-full bg-cover bg-center transition-all duration-250 ease-out md:group-hover:opacity-30 md:group-hover:grayscale"
            :style="'background-image: url(' + article.image + ');'"></div>
        <div data-article-headline class="absolute left-1/2 top-2 w-[200px] -translate-x-1/2 font-raleway font-bold text-shadow-[0_0_3px_#000]">{{article.title}}</div>
        <i data-article-subject aria-hidden="true"
            class="absolute left-1/2 top-1/2 h-[60px] w-[60px] translate-y-[80%] scale-40 rounded-full bg-chip bg-(image:--subject-icon) bg-(position:--subject-icon-position) bg-(size:--subject-icon-size) bg-no-repeat transition-[translate,scale] duration-300 ease-[cubic-bezier(0.175,0.885,0.32,1.175)] md:group-hover:-translate-x-1/2 md:group-hover:-translate-y-[90%] md:group-hover:scale-100 md:group-hover:delay-100"
            :class="isNorwegian ? 'translate-x-[calc(-50%+15px)]' : '-translate-x-1/2'"></i>
        <div v-if="article.teaser" data-article-teaser
            class="absolute left-1/2 top-[55%] box-border -translate-x-1/2 font-raleway font-light opacity-0 transition-all duration-250 ease-out md:group-hover:opacity-100 max-md:top-[30%] max-md:w-[200px] max-md:rounded max-md:bg-black/50 max-md:p-[5px] max-md:opacity-100 max-md:text-shadow-[0_0_3px_#000]">{{article.teaser}}</div>
        <i v-if="isNorwegian" data-article-flag aria-hidden="true"
            class="absolute left-1/2 top-[72%] box-border h-[22px] w-[22px] translate-x-[calc(-50%-15px)] translate-y-[89%] rounded-full border border-white bg-flag-no bg-[length:35px_26px] bg-[position:-7px_-3px] transition-[translate] duration-300 ease-[cubic-bezier(0.175,0.885,0.32,1.175)] md:group-hover:-translate-x-[170%] md:group-hover:-translate-y-[455%] md:group-hover:delay-100"></i>
    </a>
</template>
<script lang="ts">
import { defineComponent, type PropType } from 'vue';
import type { Article } from '../types/article';

export default defineComponent({
    props: {
        article: {
            type: Object as PropType<Article>,
            required: true
        }
    },
    computed: {
        isNorwegian(): boolean {
            return this.article.language == 'nb';
        }
    }
});
</script>
