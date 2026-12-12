import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import ArticleItem from '../../../resources/js/veiws/ArticleItem.vue';

const article = (overrides = {}) => ({
    uuid: 'a-1',
    url: 'https://haxor.test/articles/sqli',
    title: 'SQL injection 101',
    subject: 'security',
    language: 'en',
    image: '/img/sqli.webp',
    teaser: 'Learn the basics',
    ...overrides,
});

describe('ArticleItem', () => {
    it('renders a link card with subject colour, image, headline and teaser', () => {
        const wrapper = mount(ArticleItem, { props: { article: article() } });
        const a = wrapper.get('a');

        expect(a.attributes('href')).toBe('https://haxor.test/articles/sqli');
        expect(a.classes()).toEqual(expect.arrayContaining(['articleList__item', 'category__color--security']));
        expect(wrapper.get('.articleList__item--image').element.style.backgroundImage).toMatch(/^url\("?\/img\/sqli\.webp"?\)$/);
        expect(wrapper.get('.articleList__item--headline').text()).toBe('SQL injection 101');
        expect(wrapper.get('.articleList__item--teaser').text()).toBe('Learn the basics');
    });

    it('shows a single category icon and no flag for English articles', () => {
        const wrapper = mount(ArticleItem, { props: { article: article() } });

        expect(wrapper.get('.category__icon').classes()).toEqual(
            expect.arrayContaining(['category__icon--security', 'entry__category--single']),
        );
        expect(wrapper.find('.flag__icon--flagNo').exists()).toBe(false);
    });

    it('shows the Norwegian flag next to the category icon for nb articles', () => {
        const wrapper = mount(ArticleItem, { props: { article: article({ language: 'nb' }) } });

        expect(wrapper.get('.category__icon').classes()).toContain('entry__category--twoOfTwo');
        expect(wrapper.get('.flag__icon--flagNo').classes()).toContain('entry__category--oneOfTwo');
    });

    it('omits the teaser when the article has none', () => {
        const wrapper = mount(ArticleItem, { props: { article: article({ teaser: null }) } });
        expect(wrapper.find('.articleList__item--teaser').exists()).toBe(false);
    });

    it('escapes the title as text', () => {
        const wrapper = mount(ArticleItem, { props: { article: article({ title: '<img src=x onerror=alert(1)>' }) } });
        expect(wrapper.find('.articleList__item--headline img').exists()).toBe(false);
        expect(wrapper.get('.articleList__item--headline').text()).toBe('<img src=x onerror=alert(1)>');
    });
});
