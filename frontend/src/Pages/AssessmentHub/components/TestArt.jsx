import React from 'react';

/** A small moving picture of what each test is like. Decoration only. */
const Skill = () => (
  <div className="art-bars">{[0.45, 0.8, 0.6, 0.95, 0.7].map((v, i) => <i key={v} style={{ '--v': v, '--i': i }} />)}</div>
);

const Aptitude = () => (
  <svg viewBox="0 0 232 60" className="art-shapes">
    <circle cx="30" cy="30" r="20" /><rect x="70" y="10" width="40" height="40" /><path d="M150 10l22 40h-44z" />
    <circle cx="208" cy="30" r="20" className="art-shapes__missing" />
  </svg>
);

const Cs = () => (
  <svg viewBox="0 0 220 110" className="art-tree">
    <path d="M110 20L60 55M110 20l50 35M60 55L35 92M60 55l25 37M160 55l-25 37M160 55l25 37" />
    {[[110, 20], [60, 55], [160, 55], [35, 92], [85, 92], [135, 92], [185, 92]].map(([x, y], i) => (
      <circle key={x} cx={x} cy={y} r="10" style={{ '--i': i }} />
    ))}
  </svg>
);

const Interview = () => (
  <div className="wave wave--small">
    {Array.from({ length: 24 }, (_, i) => (
      <i key={i} style={{ '--h': (0.2 + Math.abs(Math.sin(i * 1.3)) * 0.8).toFixed(2), animationDelay: `-${i * 110}ms` }} />
    ))}
  </div>
);

const ART = { skill: Skill, aptitude: Aptitude, cs: Cs, interview: Interview };

const TestArt = ({ kind }) => {
  const Art = ART[kind];
  return Art ? <Art /> : null;
};

export default TestArt;
