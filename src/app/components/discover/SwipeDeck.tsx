import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
  type PanInfo,
} from 'motion/react';
import { DiscoveryCard } from './DiscoveryCard';
import { haptic } from '@/lib/haptics';
import type { DestinationCard, DiscoveryVerdict } from '@/types/database';

// Visual stack depth — how many cards we render behind the top one.
const STACK_SIZE = 3;
// Offset/scale per depth to fake the Hinge/Tinder "deck" look.
const DEPTH_OFFSET_Y = 10;
const DEPTH_SCALE_STEP = 0.04;
// Drag thresholds.
const DRAG_DISTANCE = 110;
const DRAG_VELOCITY = 650;
const FLY_DISTANCE = 900;

export interface SwipeDeckHandle {
  swipe: (verdict: DiscoveryVerdict) => void;
}

export interface SwipeDeckProps {
  cards: DestinationCard[];
  onSwipe: (card: DestinationCard, verdict: DiscoveryVerdict) => void;
}

export const SwipeDeck = forwardRef<SwipeDeckHandle, SwipeDeckProps>(function SwipeDeck(
  { cards, onSwipe },
  ref,
) {
  // Local index — how many cards from the top of `cards` have been consumed.
  // When `cards` changes (fresh deck after prefs change, etc.), reset.
  const [index, setIndex] = useState(0);
  const cardsRef = useRef(cards);
  useEffect(() => {
    if (cards !== cardsRef.current) {
      cardsRef.current = cards;
      setIndex(0);
    }
  }, [cards]);

  const visible = useMemo(() => cards.slice(index, index + STACK_SIZE), [cards, index]);

  // Motion values for the TOP card only — background cards are static.
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-260, 0, 260], [-14, 0, 14]);
  const [swipeFrac, setSwipeFrac] = useState(0);

  useMotionValueEvent(x, 'change', (v) => {
    setSwipeFrac(Math.max(-1, Math.min(1, v / 220)));
  });

  const commitSwipe = (card: DestinationCard, verdict: DiscoveryVerdict) => {
    haptic(verdict === 'planit' ? 'success' : 'warning');
    onSwipe(card, verdict);
    // Reset motion state for the NEW top card.
    x.set(0);
    setSwipeFrac(0);
    setIndex((i) => i + 1);
  };

  const flyOff = async (verdict: DiscoveryVerdict) => {
    const top = visible[0];
    if (!top) return;
    await animate(x, verdict === 'planit' ? FLY_DISTANCE : -FLY_DISTANCE, {
      duration: 0.32,
      ease: [0.32, 0.72, 0.35, 1],
    });
    commitSwipe(top, verdict);
  };

  useImperativeHandle(ref, () => ({ swipe: flyOff }), [visible]);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    const { offset, velocity } = info;
    const goRight = offset.x > DRAG_DISTANCE || velocity.x > DRAG_VELOCITY;
    const goLeft = offset.x < -DRAG_DISTANCE || velocity.x < -DRAG_VELOCITY;

    if (goRight) {
      flyOff('planit');
    } else if (goLeft) {
      flyOff('damnit');
    } else {
      // Snap back.
      animate(x, 0, { type: 'spring', stiffness: 360, damping: 28 });
    }
  };

  if (visible.length === 0) return null;

  return (
    <div className="relative w-full h-full">
      <AnimatePresence initial={false}>
        {visible
          .slice()
          .reverse() // render back-to-front so top card paints last
          .map((card, revIdx) => {
            const depth = visible.length - 1 - revIdx; // 0 = top, 1 = next, …
            const isTop = depth === 0;

            // Static transform for stack cards; motion-driven for top card.
            const scale = 1 - DEPTH_SCALE_STEP * depth;
            const y = DEPTH_OFFSET_Y * depth;

            return (
              <motion.div
                key={card.id}
                className="absolute inset-0"
                style={
                  isTop
                    ? { x, rotate, zIndex: 10 }
                    : { y, scale, zIndex: 10 - depth, pointerEvents: 'none' as const }
                }
                drag={isTop ? 'x' : false}
                dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
                dragElastic={0.85}
                onDragEnd={isTop ? handleDragEnd : undefined}
                initial={{ scale: 0.94, y: DEPTH_OFFSET_Y * STACK_SIZE, opacity: 0 }}
                animate={{
                  scale: isTop ? 1 : scale,
                  y: isTop ? 0 : y,
                  opacity: 1,
                }}
                exit={{ opacity: 0 }}
                transition={{ type: 'spring', stiffness: 320, damping: 30 }}
              >
                <DiscoveryCard card={card} swipe={isTop ? swipeFrac : 0} />
              </motion.div>
            );
          })}
      </AnimatePresence>
    </div>
  );
});
