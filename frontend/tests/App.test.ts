import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import App from '../src/App.vue'

describe('App', () => {
  it('renders the layout shell', () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: { template: '<div>home</div>' } }]
    })
    const wrapper = mount(App, {
      props: { modules: [] },
      global: { plugins: [router] }
    })
    expect(wrapper.find('.global-sidebar').exists()).toBe(true)
    expect(wrapper.find('.top-bar').exists()).toBe(true)
  })
})
