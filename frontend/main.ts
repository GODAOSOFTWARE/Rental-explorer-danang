import { createApp } from 'vue';
import App from '@frontend/App.vue';
import { i18n } from '@frontend/i18n';
import '@frontend/index.css';

const app = createApp(App);
app.use(i18n);
app.mount('#app');
