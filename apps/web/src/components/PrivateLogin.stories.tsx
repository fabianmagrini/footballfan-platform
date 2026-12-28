import { PrivateLogin, AccountControls } from './PrivateLogin';
export default { title: 'Identity/Private access', component: PrivateLogin };
export const Invitation = {};
export const Security = { render: () => <AccountControls /> };
