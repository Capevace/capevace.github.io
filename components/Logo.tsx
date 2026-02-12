export const Logo = () => {
  return (
    <>
      <svg style={{ position: "absolute", width: 0, height: 0 }}>
        <defs>
          <pattern
            id="halftonePattern"
            x="0"
            y="0"
            width="4"
            height="4"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r="1.5" fill="#9d4edd" />
          </pattern>
          <filter
            id="fakeHalftone"
            x="-50%"
            y="-50%"
            width="200%"
            height="200%"
          >
            <feImage
              xlinkHref="#halftonePattern"
              x="0"
              y="0"
              width="100%"
              height="100%"
              result="pattern"
            />
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.8"
              numOctaves="1"
              seed="1"
              result="noise"
            />
            <feColorMatrix
              in="noise"
              type="saturate"
              values="0"
              result="desaturatedNoise"
            />
            <feComponentTransfer in="desaturatedNoise" result="mask">
              <feFuncA type="discrete" tableValues="0 0 1 1" />
            </feComponentTransfer>
            <feComposite
              in="pattern"
              in2="mask"
              operator="in"
              result="pattern1"
            />
            <feComposite
              in="pattern1"
              in2="SourceGraphic"
              operator="in"
              result="textured"
            />
            <feMerge result="halftone">
              <feMergeNode in="SourceGraphic" />
              <feMergeNode in="textured" />
            </feMerge>
            <feMorphology
              operator="dilate"
              radius="1"
              in="SourceAlpha"
              result="BEVEL_10"
            />
            <feOffset dx="1" dy="1" in="BEVEL_10" result="BEVEL_20" />
            <feOffset dx="2" dy="2" in="BEVEL_10" result="BEVEL_30" />
            <feOffset dx="3" dy="3" in="BEVEL_10" result="BEVEL_40" />
            <feFlood flood-color="#ff9e6d" result="color1" />
            <feFlood flood-color="#9d4edd" result="color2" />
            <feFlood flood-color="#7c3aed" result="color3" />
            <feComposite
              in2="BEVEL_20"
              in="color1"
              operator="in"
              result="bevel1"
            />
            <feComposite
              in2="BEVEL_30"
              in="color2"
              operator="in"
              result="bevel2"
            />
            <feComposite
              in2="BEVEL_40"
              in="color3"
              operator="in"
              result="bevel3"
            />
            <feMerge>
              <feMergeNode in="bevel3" />
              <feMergeNode in="bevel2" />
              <feMergeNode in="bevel1" />
              <feMergeNode in="halftone" />
            </feMerge>
          </filter>
          <filter id="sideBlur" width="200%">
            <feGaussianBlur
              in="SourceGraphic"
              stdDeviation="8 0"
              result="blurryEdge"
            />
          </filter>
        </defs>
      </svg>
      <div className="logo-container">
        <div className="logo-lines"></div>
        <h1 className="lazer84" itemScope itemType="https://schema.org/Person">
          <span itemProp="givenName">Lukas</span>{" "}
          <span className="lazer84-last" itemProp="familyName">
            <span className="lazer84-part">Ma</span>
            <span className="lazer84-part">te</span>
            <span className="lazer84-part">f</span>
            <span className="lazer84-part">f</span>
            <span className="lazer84-part">y</span>
          </span>
          <span className="sr-only">Lukas Mateffy</span>
        </h1>
      </div>
    </>
  );
};
