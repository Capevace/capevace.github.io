import { useEffect, useState, useMemo } from 'react';
import useInterval from '@/lib/hooks/use-interval';

export const SPACE = '\u00A0';
export const CURSOR = '▉';

export default function useFakeTerminal(animation) {
	if (!animation) {
		throw new Error('FakeTerminal requires an animation');
	}

	const debugLog = () => {}; // (...args) => console.log('[TextAnimation]', ...args);

	const [frameIndex, setFrameIndex] = useState(0);
	const activeFrame = useMemo(() => {
		return animation[frameIndex];
	}, [animation, frameIndex]);

	const [animationComplete, setAnimationComplete] = useState(false);
	const [frameDelay, setFrameDelay] = useState(null);

	const [letterIndex, setLetterIndex] = useState(0);

	const initialText = Array.isArray(activeFrame.text)
		? activeFrame.text.join()
		: activeFrame.text ?? '';

	const [typedText, setTypedText] = useState(initialText);
	const [outputText, setOutputText] = useState(typedText);
	const [visibleImage, setVisibleImage] = useState(activeFrame.image);

	// const outputText = useMemo(() => {
	// 	return;
	// }, [typedText, activeFrame]);

	// const [waitingDelta, setWaitingDelta] = useState(0);
	// const [lastTime, setLastTime] = useState(Date.now());
	// const manualTick = () => {
	// 	const delta = Math.abs(now - lastTime);
	// 	const now = Date.now();

	// 	// If we've waited long enough, do next frame
	// 	if (delta >= waitingDelta) {

	// 	}

	// 	setLastTime()
	// };

	const tick = () => {
		if (frameDelay) {
			setFrameDelay(null);
			return;
		}

		// If image, display it
		if (activeFrame.image && visibleImage !== activeFrame.image) {
			debugLog('Displaying image:', activeFrame.image);
			setVisibleImage(activeFrame.image);

			return;
		} else if (activeFrame.text) {
			// We have text and not completed it yet
			const nextLetter = activeFrame.text[letterIndex];

			debugLog('Next letter:', nextLetter);

			const newText =
				activeFrame.clear && letterIndex === 0
					? nextLetter
					: typedText + nextLetter;

			setTypedText(newText);
			setOutputText(newText + (activeFrame.suffix ?? ''));
		}

		if (
			(activeFrame.image && visibleImage === activeFrame.image) ||
			letterIndex + 1 >= activeFrame.text.length
		) {
			// No text available (image), or we've reached text end

			// Move on to next frame or quit
			const nextFrameIndex = frameIndex + 1;

			if (nextFrameIndex >= animation.length) {
				debugLog('Animation complete');

				setAnimationComplete(true);
			} else {
				debugLog('Moving to next frame');

				setFrameIndex(nextFrameIndex);
				setLetterIndex(0);

				const nextFrame = animation[nextFrameIndex];
				if (nextFrame.delay) setFrameDelay(nextFrame.delay);
			}
		} else {
			setVisibleImage(null);
			setLetterIndex(letterIndex + 1);
		}
	};
	useInterval(
		tick,
		animationComplete ? null : frameDelay ?? activeFrame.interval
	);

	useEffect(() => {
		setLetterIndex(letterIndex + 1);
	}, []);

	useEffect(() => {
		debugLog('Started frame:', frameIndex, activeFrame);
	}, [frameIndex]);

	return [outputText, visibleImage];
}
