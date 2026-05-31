import "react";

type MD3Attrs = React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement>;

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "md-filled-button": MD3Attrs & {
        disabled?: boolean;
        trailingIcon?: boolean;
        type?: "button" | "submit" | "reset";
        value?: string;
      };
      "md-outlined-button": MD3Attrs & {
        disabled?: boolean;
        trailingIcon?: boolean;
        type?: "button" | "submit" | "reset";
      };
      "md-text-button": MD3Attrs & { disabled?: boolean };
      "md-filled-tonal-button": MD3Attrs & { disabled?: boolean };
      "md-elevated-button": MD3Attrs & { disabled?: boolean };
      "md-fab": MD3Attrs & {
        variant?: "surface" | "primary" | "secondary" | "tertiary";
        size?: "small" | "medium" | "large";
        label?: string;
      };
      "md-icon-button": MD3Attrs & {
        disabled?: boolean;
        toggle?: boolean;
        selected?: boolean;
        label?: string;
      };
      "md-filled-icon-button": MD3Attrs & { disabled?: boolean };
      "md-outlined-icon-button": MD3Attrs & { disabled?: boolean };
      "md-filled-text-field": MD3TextFieldAttrs;
      "md-outlined-text-field": MD3TextFieldAttrs;
      "md-outlined-select": MD3SelectAttrs;
      "md-select-option": MD3Attrs & {
        value?: string;
        disabled?: boolean;
        headline?: string;
      };
      "md-checkbox": MD3Attrs & {
        checked?: boolean;
        indeterminate?: boolean;
        disabled?: boolean;
        value?: string;
      };
      "md-switch": MD3Attrs & { selected?: boolean; disabled?: boolean; icons?: boolean };
      "md-dialog": MD3Attrs & { open?: boolean; type?: "alert" | "simple" | "fullscreen" };
      "md-list": MD3Attrs;
      "md-list-item": MD3Attrs & {
        headline?: string;
        "supporting-text"?: string;
        disabled?: boolean;
      };
      "md-circular-progress": MD3Attrs & {
        value?: number;
        max?: number;
        indeterminate?: boolean;
        closed?: boolean;
      };
      "md-linear-progress": MD3Attrs & {
        value?: number;
        max?: number;
        indeterminate?: boolean;
        closed?: boolean;
      };
      "md-tabs": MD3Attrs & { activeTabIndex?: number };
      "md-primary-tab": MD3Attrs & { active?: boolean; label?: string; icon?: string };
      "md-secondary-tab": MD3Attrs & { active?: boolean; label?: string; icon?: string };
      "md-menu": MD3Attrs & { open?: boolean; anchor?: string };
      "md-menu-item": MD3Attrs & { headline?: string; disabled?: boolean };
      "md-divider": MD3Attrs & { inset?: boolean };
      "md-icon": MD3Attrs & { name?: string };
      "md-slider": MD3Attrs & {
        value?: number; min?: number; max?: number; step?: number;
        disabled?: boolean; labeled?: boolean;
      };
    }
  }
}

interface MD3TextFieldAttrs extends MD3Attrs {
  label?: string;
  value?: string;
  placeholder?: string;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  type?: string;
  minlength?: number;
  maxlength?: number;
  pattern?: string;
  errorText?: string;
  supportingText?: string;
  hasError?: boolean;
  onInput?: (e: any) => void;
  onChange?: (e: any) => void;
}

interface MD3SelectAttrs extends MD3Attrs {
  label?: string;
  value?: string;
  disabled?: boolean;
  required?: boolean;
  hasError?: boolean;
  errorText?: string;
  supportingText?: string;
  quick?: boolean;
}
