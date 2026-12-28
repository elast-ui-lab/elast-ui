import React, { forwardRef, KeyboardEvent, useContext } from 'react';
import { TabsContext } from './context';
import { TabProps } from './types';

const Tab = forwardRef<HTMLDivElement, TabProps>((props: TabProps, ref) => {
  const { children, onKeyDown, ...restProps } = props;
  const context = useContext(TabsContext);

  if (!context) {
    throw Error('Tab must be used within a Tabs component');
  }

  const { tabIndex } = context;

  // div는 button과 달리 Enter와 Space를 눌러도 click이 일어나지 않는다
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    e.currentTarget.click();
  };

  return (
    <div
      ref={ref}
      tabIndex={0}
      role="button"
      aria-label={typeof children === 'string' ? children : 'tab'}
      onKeyDown={handleKeyDown}
      {...(tabIndex === props['data-tabindex'] ? { 'data-selected': '' } : {})}
      {...restProps}
    >
      {children}
    </div>
  );
});

Tab.displayName = 'Tab';

export default Tab;
