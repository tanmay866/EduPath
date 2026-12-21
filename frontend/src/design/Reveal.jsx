import React, { useEffect, useRef, useState } from 'react';

/**
 * Brings a block in once, as it is reached. `data-seen` also starts whatever
 * is inside it, such as bars growing. Shown at once where nothing can observe.
 */
export const Reveal = ({ as: Tag = 'div', className = '', children, ...rest }) => {
  const ref = useRef(null);
  const [seen, setSeen] = useState(() => !('IntersectionObserver' in window));

  useEffect(() => {
    if (seen || !ref.current) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setSeen(true);
      observer.disconnect();
    }, { threshold: 0.15 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [seen]);

  return <Tag ref={ref} className={`reveal ${className}`} data-seen={seen || undefined} {...rest}>{children}</Tag>;
};

export default Reveal;
