import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './ui/button';
const meta = {
  title: 'Primitives/Button',
  component: Button,
  args: { children: 'Top stories' }
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Primary: Story = {};
export const Outline: Story = { args: { variant: 'outline' } };
export const Disabled: Story = { args: { disabled: true } };
