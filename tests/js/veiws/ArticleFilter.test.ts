import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import ArticleFilter from '../../../resources/js/veiws/ArticleFilter.vue';

describe('ArticleFilter', () => {
    it('renders a checkbox showing the icon for its name', () => {
        const wrapper = mount(ArticleFilter, { props: { name: 'security', subject: 'security' } });
        const input = wrapper.get('input');

        expect(input.attributes('type')).toBe('checkbox');
        expect(input.attributes('data-filter')).toBe('security');
        expect(input.attributes('data-subject')).toBe('security');
        expect(input.element.checked).toBe(false);
    });

    it('reflects the selected prop', async () => {
        const wrapper = mount(ArticleFilter, { props: { name: 'security', subject: 'security', selected: true } });
        expect(wrapper.get('input').element.checked).toBe(true);

        await wrapper.setProps({ selected: false });
        expect(wrapper.get('input').element.checked).toBe(false);
    });

    it('emits "change" with its name when toggled', async () => {
        const wrapper = mount(ArticleFilter, { props: { name: 'nb', language: 'nb' } });

        await wrapper.get('input').trigger('change');

        expect(wrapper.emitted('change')).toEqual([['nb']]);
    });

    it.each([
        [{ name: 'security', subject: 'security' }, 'Select security filter'],
        [{ name: 'security', subject: 'security', selected: true }, 'Deselect security filter'],
        [{ name: 'nb', language: 'nb' }, 'Select Norwegian filter'],
        [{ name: 'en', language: 'en', selected: true }, 'Deselect English filter'],
    ])('has an accessible label for %o', (props, label) => {
        const wrapper = mount(ArticleFilter, { props });
        expect(wrapper.get('input').attributes('aria-label')).toBe(label);
    });
});
