import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import ArticleItem from '../../../resources/js/veiws/ArticleItem.vue';
import type { Article } from '../../../resources/js/types/article';

const article = (overrides: Partial<Article> = {}): Article => ({
    uuid: 'a-1',
    url: 'https://haxor.test/articles/sqli',
    title: 'SQL injection 101',
    subject: 'security',
    language: 'en',
    image: '/img/sqli.webp',
    teaser: 'Learn the basics',
    intro: 'What SQL injection is and how to stop it',
    ...overrides,
});

describe('ArticleItem', () => {
    it('renders a link card with subject colour, image, headline and teaser', () => {
        const wrapper = mount(ArticleItem, { props: { article: article() } });
        const a = wrapper.get('a');

        expect(a.attributes('href')).toBe('https://haxor.test/articles/sqli');
        expect(a.attributes('data-subject')).toBe('security');
        const image = wrapper.get('[data-article-image]').element;
        if (!(image instanceof HTMLElement)) throw new Error('expected an element');
        expect(image.style.backgroundImage).toMatch(/^url\("?\/img\/sqli\.webp"?\)$/);
        expect(wrapper.get('[data-article-headline]').text()).toBe('SQL injection 101');
        expect(wrapper.get('[data-article-teaser]').text()).toBe('Learn the basics');
    });

    it('centres the subject icon and shows no flag for English articles', () => {
        const wrapper = mount(ArticleItem, { props: { article: article() } });

        expect(wrapper.get('[data-article-subject]').classes()).toContain('-translate-x-1/2');
        expect(wrapper.find('[data-article-flag]').exists()).toBe(false);
    });

    it('shows the Norwegian flag next to the subject icon for nb articles', () => {
        const wrapper = mount(ArticleItem, { props: { article: article({ language: 'nb' }) } });

        expect(wrapper.get('[data-article-subject]').classes()).toContain('translate-x-[calc(-50%+15px)]');
        expect(wrapper.find('[data-article-flag]').exists()).toBe(true);
    });

    it('omits the teaser when the article has none', () => {
        const wrapper = mount(ArticleItem, { props: { article: article({ teaser: null }) } });
        expect(wrapper.find('[data-article-teaser]').exists()).toBe(false);
    });

    it('escapes the title as text', () => {
        const wrapper = mount(ArticleItem, { props: { article: article({ title: '<img src=x onerror=alert(1)>' }) } });
        expect(wrapper.find('[data-article-headline] img').exists()).toBe(false);
        expect(wrapper.get('[data-article-headline]').text()).toBe('<img src=x onerror=alert(1)>');
    });
});
