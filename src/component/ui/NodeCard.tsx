/** Standard card: photo or initials, name, title, tag and accent colour. */
import type { CSSProperties } from 'react';
import type { OrgNode } from '../../core/types';
import { Avatar } from './Avatar';

export function NodeCard({ node }: { node: OrgNode }) {
  const style = node.color ? ({ '--roc-node-accent': node.color } as CSSProperties) : undefined;
  return (
    <div className="roc-card" style={style}>
      <Avatar name={node.name} image={node.image} />
      <div className="roc-card-text">
        <span className="roc-name" title={node.name}>
          {node.name}
        </span>
        {node.title && (
          <span className="roc-title" title={node.title}>
            {node.title}
          </span>
        )}
        {node.tag && <span className="roc-tag">{node.tag}</span>}
      </div>
    </div>
  );
}
