export interface AboutVariantProps {
  /** Navigate back to the home page */
  onClose: () => void;
  /** Client-side navigation, e.g. navigate("/projects") */
  navigate: (path: string) => void;
}
