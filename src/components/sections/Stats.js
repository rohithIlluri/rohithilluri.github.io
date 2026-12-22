import React, { useState, useEffect } from 'react';
import { COMPONENT_STYLES } from '../../constants/theme';
import OdometerValue from '../ui/OdometerValue';
import TextParticles from '../ui/TextParticles';

const MONO_FONT = '14px "JetBrains Mono", ui-monospace, monospace';

const Stats = () => {
  const [isDark, setIsDark] = useState(
    () => document.documentElement.classList.contains('dark')
  );

  // Watch for dark mode changes
  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  const stats = [
    { label: 'Deadlift PR', value: '340 lbs' },
    { label: 'Bench Press', value: '180 lbs' },
    { label: 'Run', value: '11.32 miles' },
    { label: 'Typing 30s', value: '95 wpm' },
    { label: 'Typing 15s', value: '103.13 wpm' },
  ];

  return (
    <section id="stats" className={COMPONENT_STYLES.section.base} aria-label="Stats section">
      <div className={COMPONENT_STYLES.section.container}>
        <div className="mb-8">
          <TextParticles
            text="STATS"
            font='28px "JetBrains Mono", ui-monospace, monospace'
            dark={isDark}
          />
        </div>

        <dl className="space-y-4">
          {stats.map((stat, index) => (
            <div key={index} className="flex justify-between items-center">
              <dt className="text-black dark:text-white text-sm font-bold font-mono tracking-[0.2em]">
                {stat.label}
              </dt>
              <dd className="text-black dark:text-white text-sm font-bold font-mono tracking-[0.2em]">
                <OdometerValue value={stat.value} font={MONO_FONT} dark={isDark} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};

export default Stats;
