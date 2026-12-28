import React, { forwardRef, useCallback, useContext, useEffect, useRef } from 'react';
import { combineRefs } from '../../utils/common';
import styles from './combobox.module.css';
import { ComboBoxContext } from './context';
import { ComboBoxContextType, InputProps } from './types';

const Input = forwardRef<HTMLInputElement, InputProps>((props: InputProps, ref) => {
  const { children, className, placeholder, ...restProps } = props;
  const inputRef = useRef<HTMLInputElement>();
  const combineRef = combineRefs<HTMLInputElement>(inputRef, ref);

  const {
    isTyping,
    inputValue,
    filteredOptions,
    onValueChange,
    setOpen,
    setIsTyping,
    setFocusIndex,
    setSelectedValue,
    setInputValue,
    getSelectedLabel,
    getFocusedOption,
  } = useContext(ComboBoxContext) as ComboBoxContextType<any>;

  const selectedLabel = getSelectedLabel();

  const handleClickOutside = useCallback(
    (e?: MouseEvent) => {
      if (!e || e.target !== inputRef.current) {
        setOpen(false);
        setIsTyping(false);
        setFocusIndex(-1);
        inputRef.current?.blur();
      }
    },
    [setFocusIndex, setIsTyping, setOpen]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const keyHandlers: Record<string, () => void> = {
        Enter: () => {
          const focusedOption = getFocusedOption();
          if (focusedOption) {
            const optionValue = focusedOption.props.value;
            handleClickOutside();
            setSelectedValue(optionValue);
            onValueChange?.(optionValue);
          }
        },
        ArrowUp: () => {
          setFocusIndex(prev => Math.max(prev - 1, -1));
        },
        ArrowDown: () => {
          setFocusIndex(prev => Math.min(prev + 1, filteredOptions.length - 1));
        },
        Escape: () => {
          handleClickOutside();
        },
      };

      if (e.key in keyHandlers) {
        // 한글 조합 중에 누른 키는 IME가 처리하고, 조합이 끝나면 브라우저가 같은 키를 다시 보낸다.
        // Safari는 이때 isComposing이 false라서 keyCode 229로 구분한다.
        if (e.nativeEvent.isComposing || e.keyCode === 229) return;
        e.preventDefault();
        keyHandlers[e.key]();
      } else if (e.key === 'Tab') {
        setOpen(false);
      } else {
        setOpen(true);
      }
    },
    [
      filteredOptions,
      handleClickOutside,
      onValueChange,
      setFocusIndex,
      setOpen,
      setSelectedValue,
      getFocusedOption,
    ]
  );

  useEffect(() => {
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, [handleClickOutside]);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setIsTyping(true);
      setFocusIndex(-1);
      setInputValue(e.target.value);
    },
    [setFocusIndex, setIsTyping, setInputValue]
  );

  const handleFocus = () => inputRef.current?.setAttribute('data-focus', 'true');
  const handleBlur = () => inputRef.current?.setAttribute('data-focus', 'false');

  return (
    <div>
      <input
        ref={combineRef}
        className={`${styles.comboInput} ${className || ''}`}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        value={isTyping ? inputValue : (selectedLabel as string) || ''}
        onChange={handleInputChange}
        onClick={() => setOpen(true)}
        aria-autocomplete="list"
        {...restProps}
      />
      {children}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;
