import type { Meta, StoryObj } from '@storybook/react-vite';
import { EvidenceBadge } from './EvidenceBadge';
import { evidenceStatusSchema } from '@footballfan/contracts';
const meta = {
  title: 'Editorial/Evidence badge',
  component: EvidenceBadge,
  argTypes: { status: { control: 'select', options: evidenceStatusSchema.options } }
} satisfies Meta<typeof EvidenceBadge>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Reported: Story = { args: { status: 'reported' } };
export const AllStates: Story = {
  args: { status: 'reported' },
  render: () => (
    <div className="flex flex-col items-start gap-3">
      {evidenceStatusSchema.options.map((status) => (
        <EvidenceBadge key={status} status={status} />
      ))}
    </div>
  )
};
