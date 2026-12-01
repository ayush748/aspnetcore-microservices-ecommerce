import { useState } from 'react';
import { getProductVisual } from './Storefront';

interface Props {
  src?: string | null;
  name: string;
  category: string;
  className?: string;
  iconClassName?: string;
}

export default function ProductImage({
  src,
  name,
  category,
  className = 'w-full h-full object-cover',
  iconClassName = 'h-20 w-20',
}: Props) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }

  const { Icon, bg, color } = getProductVisual(name, category);
  return (
    <div className={`w-full h-full bg-gradient-to-br ${bg} flex items-center justify-center`}>
      <Icon className={`${iconClassName} ${color}`} />
    </div>
  );
}
