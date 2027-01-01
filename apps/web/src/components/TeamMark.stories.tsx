import { TeamMark } from './Shortcuts';
import '../styles.css';
export default { title: 'Reader/Rights-safe team initials', component: TeamMark };
export const Narrow = {
  args: { label: 'Coast United' },
  render: () => (
    <div style={{ width: 280 }}>
      <span className="shortcut">
        <TeamMark label="Coast United" />
        Coast United · Following
      </span>
    </div>
  )
};
