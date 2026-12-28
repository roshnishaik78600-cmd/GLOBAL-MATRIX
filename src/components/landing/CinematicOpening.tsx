import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Link } from "@/lib/router-shim";
import { Button } from "@/components/ui/button";
import earth from "@/assets/earth-cinematic.webp.asset.json";
import mobileEarth from "@/assets/earth-cinematic-mobile.webp.asset.json";

/** Scroll follows the reader, never a timer. Artwork is not a source observation. */
export function CinematicOpening() {
  const target = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 110]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);
  return (
    <header ref={target} className="gm-cinematic-opening" id="start">
      <motion.div className="gm-cinematic-image" style={reduced ? undefined : { y, scale }}>
        <picture>
          <source media="(max-width: 767px)" srcSet={mobileEarth.url} />
          <img src={earth.url} alt="" width={1792} height={1008} fetchPriority="high" />
        </picture>
      </motion.div>
      <div className="gm-cinematic-shade" aria-hidden="true" />
      <div className="gm-cinematic-content gm-premium-width">
        <div className="gm-premium-kicker">
          <span>GEOPOLITICAL & SUPPLY-CHAIN INTELLIGENCE</span>
          <span>GLOBALMATRIX / FIELD OF VIEW 01</span>
        </div>
        <h1>
          A world connected.
          <br />
          <span>A business exposed.</span>
        </h1>
        <p className="gm-cinematic-deck">
          The world does not move in isolation.
          <br />
          Neither does your business.
        </p>
        <p className="gm-cinematic-description">
          Explore how geopolitical developments connect to your suppliers, sourcing countries and
          critical trade routes.
        </p>
        <div className="gm-premium-actions">
          <Button asChild size="lg">
            <Link to="/app/my-business">
              Define your business <ArrowUpRight />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <a href="#world-map">
              Explore the intelligence <ArrowDown />
            </a>
          </Button>
        </div>
        <div className="gm-cinematic-caption">
          <span>EARTH / ARTISTIC RECONSTRUCTION</span>
          <span>ANALYSIS BELOW / SCENARIO MODEL</span>
        </div>
      </div>
      <nav className="gm-narrative-line gm-premium-width" aria-label="Intelligence narrative">
        <a href="#world-map">
          <span>01</span> The world
        </a>
        <a href="#trace-event">
          <span>02</span> Global events
        </a>
        <a href="#dependencies">
          <span>03</span> Business exposure
        </a>
        <a href="#evidence">
          <span>04</span> Evidence & decisions
        </a>
        <motion.div
          className="gm-narrative-progress"
          aria-hidden="true"
          style={{ scaleX: reduced ? 0 : scrollYProgress }}
        />
      </nav>
    </header>
  );
}
