import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ForwardedRef,
} from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';

const PASSWORD_MASK_CHARACTER = '\u2022';

// Ajuste aqui: stiffness maior = mais rapido; damping maior = mais macio/menos elastico.
const SMOOTH_CARET_SPRING = { stiffness: 500, damping: 30, mass: 0.5 };
const REDUCED_MOTION_SPRING = { stiffness: 10000, damping: 100, mass: 0.1 };

interface SmoothInputProps extends ComponentPropsWithoutRef<'input'> {
  caretClassName?: string;
  visualValue?: string;
}

const setInputRefs = (element: HTMLInputElement | null, localRef: { current: HTMLInputElement | null }, forwardedRef: ForwardedRef<HTMLInputElement>) => {
  localRef.current = element;

  if (typeof forwardedRef === 'function') {
    forwardedRef(element);
    return;
  }

  if (forwardedRef) {
    forwardedRef.current = element;
  }
};

const getMeasuredText = (input: HTMLInputElement, visualValue?: string) => {
  const cursorIndex = input.selectionStart ?? 0;
  if (visualValue !== undefined) return visualValue.slice(0, cursorIndex);
  if (input.type === 'password') return PASSWORD_MASK_CHARACTER.repeat(cursorIndex);
  return input.value.slice(0, cursorIndex);
};

const SmoothInput = forwardRef<HTMLInputElement, SmoothInputProps>(
  ({ caretClassName = 'bg-white', onBlur, onChange, onClick, onFocus, onKeyUp, onSelect, style, visualValue, ...props }, forwardedRef) => {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const measureRef = useRef<HTMLSpanElement | null>(null);
    const caretLeft = useMotionValue(0);
    const caretTop = useMotionValue(0);
    const caretHeight = useMotionValue(14);
    const caretOpacity = useMotionValue(0);
    const shouldReduceMotion = useReducedMotion();
    const springCaretLeft = useSpring(caretLeft, shouldReduceMotion ? REDUCED_MOTION_SPRING : SMOOTH_CARET_SPRING);

    const syncMeasureStyles = useCallback(() => {
      const input = inputRef.current;
      const measure = measureRef.current;
      if (!input || !measure) return;

      const styles = window.getComputedStyle(input);
      measure.style.font = `${styles.fontStyle} ${styles.fontWeight} ${styles.fontSize} ${styles.fontFamily}`;
      measure.style.letterSpacing = styles.letterSpacing;
      measure.style.fontFeatureSettings = styles.fontFeatureSettings;
      measure.style.fontVariationSettings = styles.fontVariationSettings;
    }, []);

    const updateCaret = useCallback(() => {
      const input = inputRef.current;
      const measure = measureRef.current;
      if (!input || !measure || document.activeElement !== input) return;

      const selectionStart = input.selectionStart ?? 0;
      const selectionEnd = input.selectionEnd ?? 0;
      if (selectionStart !== selectionEnd) {
        caretOpacity.set(0);
        return;
      }

      syncMeasureStyles();
      measure.textContent = getMeasuredText(input, visualValue);

      const rect = input.getBoundingClientRect();
      const styles = window.getComputedStyle(input);
      const paddingLeft = parseFloat(styles.paddingLeft) || 0;
      const paddingRight = parseFloat(styles.paddingRight) || 0;
      const fontSize = parseFloat(styles.fontSize) || 14;
      const nextCaretHeight = fontSize * 0.9;
      const absoluteTextWidth = measure.offsetWidth + paddingLeft;
      const maxScroll = Math.max(0, input.scrollWidth - input.clientWidth);
      const visibleRight = input.scrollLeft + input.clientWidth - paddingRight;
      const visibleLeft = input.scrollLeft + paddingLeft;

      if (absoluteTextWidth > visibleRight) {
        input.scrollLeft = Math.min(absoluteTextWidth - input.clientWidth + paddingRight, maxScroll);
      } else if (absoluteTextWidth < visibleLeft) {
        input.scrollLeft = Math.max(0, absoluteTextWidth - paddingLeft);
      }

      const minLeft = rect.left + paddingLeft - 1;
      const maxLeft = rect.right - paddingRight;
      const nextLeft = Math.min(Math.max(rect.left + absoluteTextWidth - input.scrollLeft, minLeft), maxLeft);
      caretLeft.set(nextLeft);
      caretTop.set(rect.top + (rect.height - nextCaretHeight) / 2);
      caretHeight.set(nextCaretHeight);
      caretOpacity.set(1);
    }, [caretHeight, caretLeft, caretOpacity, caretTop, syncMeasureStyles, visualValue]);

    useEffect(() => {
      updateCaret();
    }, [props.type, props.value, updateCaret, visualValue]);

    useEffect(() => {
      const input = inputRef.current;
      if (!input) return;

      const updateNextFrame = () => requestAnimationFrame(updateCaret);
      const handleSelectionChange = () => {
        if (document.activeElement === input) updateNextFrame();
      };

      document.addEventListener('selectionchange', handleSelectionChange);
      input.addEventListener('scroll', updateNextFrame);
      window.addEventListener('resize', updateNextFrame);
      window.addEventListener('scroll', updateNextFrame, true);

      const resizeObserver = new ResizeObserver(updateNextFrame);
      resizeObserver.observe(input);

      return () => {
        document.removeEventListener('selectionchange', handleSelectionChange);
        input.removeEventListener('scroll', updateNextFrame);
        window.removeEventListener('resize', updateNextFrame);
        window.removeEventListener('scroll', updateNextFrame, true);
        resizeObserver.disconnect();
      };
    }, [updateCaret]);

    const inputStyle: CSSProperties = { ...style, caretColor: 'transparent' };

    return (
      <>
        <input
          {...props}
          ref={(element) => setInputRefs(element, inputRef, forwardedRef)}
          style={inputStyle}
          onFocus={(event) => {
            onFocus?.(event);
            requestAnimationFrame(updateCaret);
          }}
          onChange={(event) => {
            onChange?.(event);
            requestAnimationFrame(updateCaret);
          }}
          onClick={(event) => {
            onClick?.(event);
            requestAnimationFrame(updateCaret);
          }}
          onKeyUp={(event) => {
            onKeyUp?.(event);
            requestAnimationFrame(updateCaret);
          }}
          onSelect={(event) => {
            onSelect?.(event);
            requestAnimationFrame(updateCaret);
          }}
          onBlur={(event) => {
            caretOpacity.set(0);
            onBlur?.(event);
          }}
        />
        <span ref={measureRef} aria-hidden="true" className="pointer-events-none invisible fixed left-0 top-0 whitespace-pre" />
        <motion.span
          aria-hidden="true"
          className={`pointer-events-none fixed left-0 top-0 z-[60] w-px ${caretClassName}`}
          style={{ x: springCaretLeft, y: caretTop, height: caretHeight, opacity: caretOpacity }}
        />
      </>
    );
  },
);

SmoothInput.displayName = 'SmoothInput';

export default SmoothInput;
