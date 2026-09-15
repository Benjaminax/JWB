# JWB CORE - EXTENSIVE FIGMA DESIGN PROMPT

## PROJECT OVERVIEW

**Project Name:** JWB Core - Health App Certification Platform
**Design Aesthetic:** Clean, professional, medical-grade, minimalist
**Color Palette:** White background with black accents only (grayscale)
**Typography:** Inter Tight (Primary), Friends Semi Bold (Headings/Accents)
**Icon Style:** Outline stroke, consistent weight (1.5px), no emojis

---

## DESIGN SYSTEM SPECIFICATIONS

### COLOR PALETTE (Strictly Monochromatic)

```
┌─────────────────────────────────────────────────────────────────┐
│                    GRAYSCALE COLOR SYSTEM                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  WHITE SCALE                                                    │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ #FFFFFF - Pure White (Backgrounds, Cards)               │   │
│  │ #FAFAFA - Off White (Secondary backgrounds)             │   │
│  │ #F5F5F5 - Light Gray (Dividers, disabled states)        │   │
│  │ #EEEEEE - Border Light (Input borders)                  │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  GRAY SCALE                                                     │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ #9E9E9E - Placeholder Text, Icons (lighter)            │   │
│  │ #757575 - Secondary Text, Labels                        │   │
│  │ #616161 - Body Text                                     │   │
│  │ #424242 - Primary Text                                  │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  BLACK SCALE (ACCENT)                                           │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ #212121 - Headings, Important text                      │   │
│  │ #111111 - Dark accents, hover states                    │   │
│  │ #000000 - Pure Black (Borders, specific accents)       │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  SEMANTIC COLORS (Limited use - status only)                    │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ #10B981 - Success (Green - for PASS/COMPLETE only)     │   │
│  │ #F59E0B - Warning (Amber - for PARTIAL only)           │   │
│  │ #EF4444 - Error (Red - for FAIL/ERROR only)            │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### TYPOGRAPHY SYSTEM

```
┌─────────────────────────────────────────────────────────────────┐
│                    TYPOGRAPHY SPECIFICATIONS                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  PRIMARY FONT: Inter Tight                                      │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Body text, labels, inputs, buttons, navigation          │   │
│  │ Weights: Regular (400), Medium (500)                    │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ACCENT FONT: Friends Semi Bold                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Headings (H1, H2, H3), certification badges, numbers    │   │
│  │ Weight: Semi Bold (600) only                            │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  TYPE SCALE                                                    │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ H1: 48px / 56px line-height / Friends Semi Bold        │   │
│  │ H2: 32px / 40px line-height / Friends Semi Bold        │   │
│  │ H3: 24px / 32px line-height / Friends Semi Bold        │   │
│  │ H4: 20px / 28px line-height / Friends Semi Bold        │   │
│  │ Body Large: 18px / 26px / Inter Tight Regular          │   │
│  │ Body: 16px / 24px / Inter Tight Regular                │   │
│  │ Body Small: 14px / 20px / Inter Tight Regular          │   │
│  │ Label: 12px / 16px / Inter Tight Medium                │   │
│  │ Button: 14px / 20px / Inter Tight Medium               │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### SPACING SYSTEM

```
┌─────────────────────────────────────────────────────────────────┐
│                      SPACING TOKENS                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Base unit: 4px                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ 0: 0px                                                   │   │
│  │ 1: 4px                                                   │   │
│  │ 2: 8px                                                   │   │
│  │ 3: 12px                                                  │   │
│  │ 4: 16px                                                  │   │
│  │ 5: 20px                                                  │   │
│  │ 6: 24px                                                  │   │
│  │ 8: 32px                                                  │   │
│  │ 10: 40px                                                 │   │
│  │ 12: 48px                                                 │   │
│  │ 16: 64px                                                 │   │
│  │ 20: 80px                                                 │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### BORDER RADIUS

```
┌─────────────────────────────────────────────────────────────────┐
│                      BORDER RADIUS                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ None: 0px - Tables, dividers                            │   │
│  │ Small: 4px - Inputs, small buttons                      │   │
│  │ Medium: 8px - Cards, modals, primary buttons            │   │
│  │ Large: 12px - Large cards, containers                   │   │
│  │ Full: 9999px - Pills, badges, avatars                   │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### SHADOW SYSTEM

```
┌─────────────────────────────────────────────────────────────────┐
│                      SHADOW TOKENS                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Shadow 0 (None): 0px 0px 0px rgba(0,0,0,0)             │   │
│  │                                                          │   │
│  │ Shadow 1 (Subtle):                                      │   │
│  │ 0px 1px 2px rgba(0,0,0,0.05)                           │   │
│  │                                                          │   │
│  │ Shadow 2 (Card Default):                                │   │
│  │ 0px 1px 3px rgba(0,0,0,0.1),                           │   │
│  │ 0px 1px 2px rgba(0,0,0,0.06)                           │   │
│  │                                                          │   │
│  │ Shadow 3 (Hover):                                       │   │
│  │ 0px 4px 6px rgba(0,0,0,0.1),                           │   │
│  │ 0px 2px 4px rgba(0,0,0,0.06)                           │   │
│  │                                                          │   │
│  │ Shadow 4 (Dropdowns/Modals):                            │   │
│  │ 0px 10px 15px rgba(0,0,0,0.1),                         │   │
│  │ 0px 4px 6px rgba(0,0,0,0.05)                           │   │
│  │                                                          │   │
│  │ Shadow 5 (Heavy - overlays):                            │   │
│  │ 0px 20px 25px rgba(0,0,0,0.15),                        │   │
│  │ 0px 10px 10px rgba(0,0,0,0.05)                         │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## COMPONENT SPECIFICATIONS

### BUTTONS

```
┌─────────────────────────────────────────────────────────────────┐
│                         BUTTON VARIANTS                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  PRIMARY BUTTON (Solid Black)                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Background: #000000                                     │   │
│  │ Text: #FFFFFF / Inter Tight Medium / 14px              │   │
│  │ Padding: 10px 20px                                      │   │
│  │ Border Radius: 8px                                      │   │
│  │ Hover: Background #212121                               │   │
│  │ Active: Background #111111                              │   │
│  │ Disabled: Background #EEEEEE / Text #9E9E9E            │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  SECONDARY BUTTON (Outline)                                     │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Background: Transparent                                 │   │
│  │ Border: 1px solid #000000                               │   │
│  │ Text: #000000 / Inter Tight Medium / 14px              │   │
│  │ Padding: 10px 20px                                      │   │
│  │ Border Radius: 8px                                      │   │
│  │ Hover: Background #FAFAFA                               │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  GHOST BUTTON                                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Background: Transparent                                 │   │
│  │ Text: #616161 / Inter Tight Medium / 14px              │   │
│  │ Padding: 10px 16px                                      │   │
│  │ Border Radius: 8px                                      │   │
│  │ Hover: Background #F5F5F5                               │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ICON BUTTON                                                    │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Size: 36px x 36px (square)                              │   │
│  │ Icon size: 18px x 18px                                  │   │
│  │ Border Radius: 8px                                      │   │
│  │ Hover: Background #F5F5F5                               │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### INPUT FIELDS

```
┌─────────────────────────────────────────────────────────────────┐
│                       INPUT SPECIFICATIONS                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  TEXT INPUT (Default)                                           │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Height: 44px                                             │   │
│  │ Background: #FFFFFF                                     │   │
│  │ Border: 1px solid #EEEEEE                               │   │
│  │ Border Radius: 8px                                      │   │
│  │ Padding: 0px 16px                                       │   │
│  │ Font: 16px / Inter Tight Regular / #424242             │   │
│  │ Placeholder: #9E9E9E                                    │   │
│  │ Focus: Border #000000 + Shadow 1                        │   │
│  │ Error: Border #EF4444                                   │   │
│  │ Disabled: Background #F5F5F5 / Text #9E9E9E            │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  TEXTAREA                                                       │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Min Height: 100px                                        │   │
│  │ Padding: 12px 16px                                      │   │
│  │ Same styling as text input                              │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  LABEL                                                          │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Font: 14px / Inter Tight Medium / #424242              │   │
│  │ Margin Bottom: 8px                                      │   │
│  │ Required indicator: * #EF4444 after label              │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### CARDS

```
┌─────────────────────────────────────────────────────────────────┐
│                        CARD SPECIFICATIONS                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  DEFAULT CARD                                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Background: #FFFFFF                                     │   │
│  │ Border: 1px solid #EEEEEE                               │   │
│  │ Border Radius: 12px                                     │   │
│  │ Shadow: Shadow 2                                        │   │
│  │ Padding: 24px                                           │   │
│  │ Hover: Shadow 3                                         │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  CARD HEADER                                                    │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Border Bottom: 1px solid #EEEEEE                        │   │
│  │ Padding Bottom: 16px                                    │   │
│  │ Margin Bottom: 16px                                     │   │
│  │ Font: 20px / Friends Semi Bold / #212121               │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  CARD FOOTER                                                    │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Border Top: 1px solid #EEEEEE                           │   │
│  │ Padding Top: 16px                                       │   │
│  │ Margin Top: 16px                                        │   │
│  │ Background: #FAFAFA (optional)                         │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### CERTIFICATION BADGES

```
┌─────────────────────────────────────────────────────────────────┐
│                    CERTIFICATION BADGE STYLES                    │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  GOLD BADGE                                                     │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Background: #000000 (Black)                             │   │
│  │ Text: #FFFFFF / Friends Semi Bold / 14px               │   │
│  │ Icon: Star outline (black stroke, white fill)          │   │
│  │ Border Radius: 9999px (pill)                           │   │
│  │ Padding: 4px 12px                                      │   │
│  │ Inner shadow: subtle gold tint (opacity only)          │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  SILVER BADGE                                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Background: #424242 (Dark Gray)                         │   │
│  │ Text: #FFFFFF / Friends Semi Bold / 14px               │   │
│  │ Icon: Shield outline                                    │   │
│  │ Border Radius: 9999px (pill)                           │   │
│  │ Padding: 4px 12px                                      │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  BRONZE BADGE                                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Background: #757575 (Medium Gray)                       │   │
│  │ Text: #FFFFFF / Friends Semi Bold / 14px               │   │
│  │ Icon: Shield outline                                    │   │
│  │ Border Radius: 9999px (pill)                           │   │
│  │ Padding: 4px 12px                                      │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  FAIL BADGE                                                     │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Background: #FFFFFF                                     │   │
│  │ Border: 1px solid #EF4444                              │   │
│  │ Text: #EF4444 / Friends Semi Bold / 14px              │   │
│  │ Icon: Cross outline                                     │   │
│  │ Border Radius: 9999px (pill)                           │   │
│  │ Padding: 4px 12px                                      │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### PROGRESS INDICATORS

```
┌─────────────────────────────────────────────────────────────────┐
│                   PROGRESS BAR SPECIFICATIONS                    │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  LINEAR PROGRESS                                                │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Height: 8px                                              │   │
│  │ Background Track: #EEEEEE                               │   │
│  │ Background Fill: #000000                                │   │
│  │ Border Radius: 9999px                                   │   │
│  │ Label: 14px / Inter Tight Regular / #616161            │   │
│  │ Position: Right side of bar                             │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  CIRCULAR PROGRESS                                              │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Size: 80px x 80px                                       │   │
│  │ Stroke Width: 6px                                       │   │
│  │ Track Color: #EEEEEE                                    │   │
│  │ Fill Color: #000000                                     │   │
│  │ Center Text: 24px / Friends Semi Bold / #212121        │   │
│  │ Subtext: 12px / Inter Tight Regular / #757575          │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### TABLES

```
┌─────────────────────────────────────────────────────────────────┐
│                       TABLE SPECIFICATIONS                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  DATA TABLE                                                     │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Width: 100%                                              │   │
│  │ Border Collapse: Separate                                │   │
│  │ Border Spacing: 0                                        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  TABLE HEADER                                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Background: #FAFAFA                                     │   │
│  │ Border Bottom: 1px solid #EEEEEE                        │   │
│  │ Padding: 12px 16px                                      │   │
│  │ Font: 14px / Inter Tight Medium / #616161              │   │
│  │ Text Align: Left                                        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  TABLE CELL                                                    │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Padding: 16px                                           │   │
│  │ Font: 14px / Inter Tight Regular / #424242             │   │
│  │ Border Bottom: 1px solid #EEEEEE                        │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  TABLE ROW HOVER                                               │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ Background: #FAFAFA                                     │   │
│  │ Transition: 0.2s ease                                   │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## PAGE LAYOUTS (FIGMA FRAMES)

### FRAME 1: LANDING PAGE

**Frame Size:** Desktop 1440 x 900 (Auto Layout Vertical)

```
┌─────────────────────────────────────────────────────────────────┐
│  NAVIGATION BAR (Height: 72px, Auto Layout Horizontal)          │
│  ├─ Logo: "JWB CORE" / Friends Semi Bold / 20px / #000000      │
│  ├─ Spacer (Auto)                                                │
│  ├─ Nav Links: "Features" "How It Works" "Pricing" (Ghost)     │
│  ├─ Spacer (16px)                                               │
│  ├─ Button: "Login" (Ghost)                                     │
│  └─ Button: "Get Started" (Primary, small)                      │
├─────────────────────────────────────────────────────────────────┤
│  HERO SECTION (Padding: 80px 64px, Auto Layout Vertical)        │
│  ├─ Badge: "AF-HIT SCORE Certified" (Pill, Black BG)           │
│  ├─ Spacer (16px)                                               │
│  ├─ H1: "The Core of" (Friends Semi Bold, 48px)                │
│  ├─ H1: "Health App Certification" (Friends Semi Bold, 48px)   │
│  ├─ Spacer (16px)                                               │
│  ├─ Body Large: "Automated evaluation against Africa's"        │
│  ├─ Body Large: "digital health standards"                     │
│  ├─ Spacer (32px)                                               │
│  ├─ Auto Layout Horizontal (Gap: 16px)                         │
│  │  ├─ Primary Button: "Start Free Evaluation"                │
│  │  └─ Secondary Button: "Watch Demo"                         │
│  └─ Spacer (48px)                                               │
│  ├─ Stats Row (Auto Layout Horizontal, Gap: 48px)              │
│  │  ├─ Stat Item: "5" / Friends Semi Bold / 32px / "Domains"  │
│  │  ├─ Divider: Vertical line 1px #EEEEEE                     │
│  │  ├─ Stat Item: "22" / Friends Semi Bold / 32px / "Criteria"│
│  │  ├─ Divider: Vertical line 1px #EEEEEE                     │
│  │  └─ Stat Item: "4" / Friends Semi Bold / 32px / "Levels"   │
│  └─ Spacer (80px)                                               │
├─────────────────────────────────────────────────────────────────┤
│  HOW IT WORKS (Background: #FAFAFA, Padding: 80px 64px)        │
│  ├─ H2: "How It Works" (Center aligned)                        │
│  ├─ Spacer (48px)                                               │
│  ├─ Steps Row (Auto Layout Horizontal, Gap: 32px)              │
│  │  ├─ Step Card 1 (Auto Layout Vertical, Center)              │
│  │  │  ├─ Number Circle: "01" / Friends Semi Bold / 24px       │
│  │  │  ├─ Spacer (16px)                                        │
│  │  │  ├─ H4: "Submit GitHub URL"                             │
│  │  │  └─ Body Small: "Paste your repository link"            │
│  │  ├─ Step Card 2 (Same structure)                            │
│  │  ├─ Step Card 3 (Same structure)                            │
│  │  └─ Step Card 4 (Same structure)                            │
│  └─ Spacer (80px)                                               │
├─────────────────────────────────────────────────────────────────┤
│  FOOTER (Border Top: 1px solid #EEEEEE, Padding: 48px 64px)    │
│  ├─ Auto Layout Horizontal                                      │
│  │  ├─ Logo + Copyright                                        │
│  │  ├─ Spacer (Auto)                                           │
│  │  └─ Footer Links: "Privacy" "Terms" "Contact"              │
│  └─ Spacer (16px)                                               │
└─────────────────────────────────────────────────────────────────┘
```

### FRAME 2: LOGIN PAGE

**Frame Size:** Desktop 1440 x 900 (Centered Card)

```
┌─────────────────────────────────────────────────────────────────┐
│  BACKGROUND: #FAFAFA (Full frame)                               │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ CARD (Width: 440px, Centered, Padding: 32px)           │   │
│  │  ├─ Logo: "JWB CORE" / Friends Semi Bold / 24px        │   │
│  │  ├─ Spacer (8px)                                        │   │
│  │  ├─ H3: "Welcome Back"                                 │   │
│  │  ├─ Body Small: "Sign in to your account"              │   │
│  │  ├─ Spacer (32px)                                       │   │
│  │  ├─ Label: "Email Address"                             │   │
│  │  ├─ Input: Text (Placeholder: "developer@example.com")│   │
│  │  ├─ Spacer (20px)                                       │   │
│  │  ├─ Label: "Password"                                  │   │
│  │  ├─ Input: Password (Placeholder: "••••••••")          │   │
│  │  ├─ Spacer (12px)                                       │   │
│  │  ├─ Auto Layout Horizontal (Justify Between)           │   │
│  │  │  ├─ Checkbox: "Remember me"                         │   │
│  │  │  └─ Link: "Forgot password?" (Ghost, small)         │   │
│  │  ├─ Spacer (24px)                                       │   │
│  │  ├─ Primary Button: "Sign In" (Full width)             │   │
│  │  ├─ Spacer (16px)                                       │   │
│  │  ├─ Divider: "OR" (Center text)                        │   │
│  │  ├─ Spacer (16px)                                       │   │
│  │  ├─ Secondary Button: "Continue with GitHub" (Full)    │   │
│  │  ├─ Spacer (24px)                                       │   │
│  │  ├─ Body Small (Center): "Don't have an account?"      │   │
│  │  └─ Link: "Create account" (Center, bold)              │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### FRAME 3: DEVELOPER DASHBOARD

**Frame Size:** Desktop 1440 x 900 (With Sidebar)

```
┌─────────────────────────────────────────────────────────────────┐
│  AUTO LAYOUT HORIZONTAL (Height: 100vh)                         │
│                                                                  │
│  ┌──────────────────────┐  ┌────────────────────────────────┐  │
│  │ SIDEBAR              │  │ MAIN CONTENT                   │  │
│  │ Width: 260px         │  │ (Auto Layout Vertical)         │  │
│  │ Background: #FFFFFF  │  │ Padding: 24px 32px             │  │
│  │ Border Right: 1px    │  │                                 │  │
│  │ solid #EEEEEE        │  │ TOP BAR (Auto Layout Horiz)    │  │
│  │                      │  │ ├─ H2: "Dashboard"             │  │
│  │ Logo Section:        │  │ ├─ Spacer (Auto)               │  │
│  │ Padding: 24px        │  │ └─ Avatar + Notifications      │  │
│  │ "JWB CORE" / 20px    │  │                                 │  │
│  │                      │  │ WELCOME BANNER                 │  │
│  │ Navigation:          │  │ Background: #FAFAFA            │  │
│  │ Padding Top: 32px    │  │ Border Radius: 12px            │  │
│  │ Gap: 8px             │  │ Padding: 20px 24px             │  │
│  │                      │  │ ├─ H4: "Welcome back, Benjamin"│  │
│  │ • Dashboard (Active) │  │ └─ Body Small: "Ready to certify│  │
│  │ • Evaluations        │  │    your next health app?"      │  │
│  │ • Reports            │  │                                 │  │
│  │ • Settings           │  │ SUBMISSION CARD                │  │
│  │                      │  │ Card (Default)                 │  │
│  │ User Section:        │  │ ├─ H4: "New Evaluation"        │  │
│  │ (Bottom, Padding)    │  │ ├─ Label: "GitHub Repository URL"│ │
│  │ Avatar + Name        │  │ ├─ Input + Primary Button inline │  │
│  │ "Benjamin"           │  │ └─ Body Small helper text      │  │
│  │ "ben@jwbcore.com"    │  │                                 │  │
│  │ Sign Out link        │  │ STATS ROW (Grid 4 columns)      │  │
│  │                      │  │ ├─ Stat Card 1                  │  │
│  │                      │  │ ├─ Stat Card 2                  │  │
│  │                      │  │ ├─ Stat Card 3                  │  │
│  │                      │  │ └─ Stat Card 4                  │  │
│  │                      │  │                                 │  │
│  │                      │  │ RECENT EVALUATIONS             │  │
│  │                      │  │ Card with Table                │  │
│  │                      │  │ ├─ Header + "View All" link    │  │
│  │                      │  │ └─ Data Table (5 rows)         │  │
│  └──────────────────────┘  └────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

### FRAME 4: EVALUATION STATUS PAGE

**Frame Size:** Desktop 1440 x 900

```
┌─────────────────────────────────────────────────────────────────┐
│  MAIN CONTENT (Padding: 24px 32px, Auto Layout Vertical)        │
│                                                                  │
│  BACK NAVIGATION                                                │
│  ├─ Ghost Button: "← Back to Dashboard"                        │
│  └─ Spacer (24px)                                               │
│                                                                  │
│  HEADER SECTION                                                 │
│  ├─ H2: "Evaluation in Progress"                               │
│  ├─ Body: "https://github.com/username/mama-care-plus"         │
│  │  (Text with copy icon)                                      │
│  └─ Spacer (24px)                                               │
│                                                                  │
│  OVERALL PROGRESS CARD (Card Default)                          │
│  ├─ Auto Layout Horizontal (Justify Between)                   │
│  │  ├─ H4: "Overall Progress"                                 │
│  │  └─ Body: "Estimated: 4 minutes"                           │
│  ├─ Spacer (12px)                                               │
│  ├─ Linear Progress: 35% fill                                 │
│  └─ Spacer (8px)                                                │
│  └─ Body Small: "2 of 5 domains complete"                      │
│                                                                  │
│  DOMAINS GRID (Grid 2 columns, Gap: 20px)                      │
│  ├─ Domain Card 1 - FHIR (Complete)                            │
│  │  ├─ Auto Layout Horizontal (Justify Between)               │
│  │  │  ├─ H4 + Check icon (Green)                             │
│  │  │  └─ Body: "10/10"                                       │
│  │  ├─ Linear Progress: 100% fill                             │
│  │  └─ Body Small: "FHIR R4 compliance verified"             │
│  │                                                             │
│  ├─ Domain Card 2 - WHO SMART (In Progress)                   │
│  │  ├─ Auto Layout Horizontal                                 │
│  │  │  ├─ H4 + Spinner icon (Black)                           │
│  │  │  └─ Body: "4/8"                                         │
│  │  ├─ Linear Progress: 50% fill                              │
│  │  └─ Body Small: "Analyzing CQL rules..."                  │
│  │                                                             │
│  ├─ Domain Card 3 - Shared Services (Pending)                 │
│  │  ├─ H4 + Clock icon                                        │
│  │  ├─ Linear Progress: 0% fill                               │
│  │  └─ Body Small: "Waiting in queue"                         │
│  │                                                             │
│  ├─ Domain Card 4 - Security (Pending)                        │
│  │  (Same structure)                                          │
│  │                                                             │
│  └─ Domain Card 5 - Africa Readiness (Pending)                │
│     (Same structure)                                          │
│                                                                  │
│  LIVE ACTIVITY CARD (Card Default)                             │
│  ├─ H4: "Live Activity Feed"                                  │
│  ├─ Spacer (16px)                                              │
│  ├─ Activity Log (Auto Layout Vertical, Gap: 12px)            │
│  │  ├─ Item: "✓ FHIR Validator: 45 resources validated"      │
│  │  ├─ Item: "⟳ GitHub Scanner: Analyzing dependencies..."   │
│  │  ├─ Item: "○ Document Parser: Extracting API specs"       │
│  │  └─ Item: "○ Security Agent: Checking encryption"         │
│  └─ Spacer (8px)                                               │
└─────────────────────────────────────────────────────────────────┘
```

### FRAME 5: RESULTS PAGE

**Frame Size:** Desktop 1440 x 900 (Scrollable)

```
┌─────────────────────────────────────────────────────────────────┐
│  MAIN CONTENT (Padding: 24px 32px, Auto Layout Vertical)        │
│                                                                  │
│  BACK + METADATA (Auto Layout Horizontal, Justify Between)      │
│  ├─ Ghost Button: "← Back to Dashboard"                        │
│  └─ Body Small: "Evaluation ID: EV-2025-05-28-001"            │
│                                                                  │
│  CERTIFICATION BANNER (Card, Center aligned)                   │
│  ├─ Certification Badge (Large: 120px)                         │
│  ├─ Score: "92%" / Friends Semi Bold / 64px / #000000          │
│  ├─ H3: "AF-HIT SCORE"                                         │
│  ├─ Badge: "GOLD CERTIFICATION" (Pill, Black BG)              │
│  └─ Body Small: "Exemplary Compliance - Ready for Deployment"  │
│                                                                  │
│  METRICS ROW (Grid 3 columns, Gap: 20px)                       │
│  ├─ Metric Card: "44/44" / "Max Score"                         │
│  ├─ Metric Card: "1.2 min" / "Evaluation Time"                 │
│  └─ Metric Card: "May 28, 2025" / "Completed"                  │
│                                                                  │
│  ACTION BUTTONS (Auto Layout Horizontal, Gap: 12px)            │
│  ├─ Primary Button: "Download PDF Report" (With icon)          │
│  ├─ Secondary Button: "Copy FHIR Response" (With icon)         │
│  ├─ Ghost Button: "Share Results"                              │
│  └─ Ghost Button: "Submit to Registry"                         │
│                                                                  │
│  DOMAIN SCORES SECTION                                         │
│  ├─ H3 + Spacer (16px)                                         │
│  └─ Domain Cards Stack (Gap: 16px)                             │
│     ├─ Domain Card 1 (Expandable)                              │
│     │  ├─ Auto Layout Horizontal (Justify Between)            │
│     │  │  ├─ H4 + "FHIR Interoperability"                     │
│     │  │  └─ Body Large: "10/10" + "100%" (Bold)              │
│     │  ├─ Linear Progress: 100% fill                          │
│     │  ├─ Spacer (12px)                                        │
│     │  ├─ Criteria List (Gap: 8px)                            │
│     │  │  ├─ Criterion: "✓ FHIR R4 Resources" (2/2)          │
│     │  │  ├─ Criterion: "✓ RESTful APIs" (2/2)               │
│     │  │  ├─ Criterion: "✓ Terminology Binding" (2/2)        │
│     │  │  ├─ Criterion: "✓ SMART on FHIR" (2/2)             │
│     │  │  └─ Criterion: "⚠ Bulk Export" (2/2)               │
│     │  └─ Spacer (8px)                                        │
│     │                                                          │
│     └─ (Repeat for D2-D5 with their scores)                   │
│                                                                  │
│  APP STORE COMPLIANCE SECTION (Card Default)                   │
│  ├─ H3: "App Store Compliance Evidence Pack"                   │
│  ├─ Spacer (20px)                                              │
│  ├─ Grid 2 columns (Gap: 24px)                                 │
│  │  ├─ Apple Section                                           │
│  │  │  ├─ Logo + "Apple App Store"                            │
│  │  │  ├─ Check list items: "Medical device evidence"         │
│  │  │  └─ "Privacy policy documentation"                      │
│  │  └─ Google Section (Same structure)                         │
│  ├─ Spacer (20px)                                              │
│  └─ Secondary Button: "Export Evidence Pack" (Full width)     │
│                                                                  │
│  FHIR OUTPUT SECTION (Collapsible Card)                        │
│  ├─ Auto Layout Horizontal (Justify Between)                   │
│  │  ├─ H3: "FHIR QuestionnaireResponse"                       │
│  │  └─ Ghost Button: "Copy JSON"                              │
│  ├─ Spacer (16px)                                              │
│  └─ Code Block (Background #F5F5F5, Padding 16px, Monospace)  │
│     └─ " { "resourceType": "QuestionnaireResponse", ... } "    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### FRAME 6: EVALUATIONS HISTORY PAGE

**Frame Size:** Desktop 1440 x 900

```
┌─────────────────────────────────────────────────────────────────┐
│  MAIN CONTENT (Padding: 24px 32px, Auto Layout Vertical)        │
│                                                                  │
│  HEADER + ACTIONS (Auto Layout Horizontal, Justify Between)     │
│  ├─ H2: "All Evaluations"                                       │
│  └─ Button Group (Ghost Buttons)                                │
│     ├─ "Export CSV"                                             │
│     └─ "Filter"                                                 │
│                                                                  │
│  SEARCH BAR (Card Default)                                      │
│  ├─ Auto Layout Horizontal (Gap: 12px)                         │
│  │  ├─ Search Icon (Left)                                      │
│  │  ├─ Input: "Search by app name or repository..."           │
│  │  └─ Filter dropdown: "All Domains" + "All Statuses"        │
│  └─ Spacer (8px)                                                │
│                                                                  │
│  DATA TABLE (Card Default, No Padding inside table)            │
│  ├─ Table Header Row                                           │
│  │  ├─ Cell: "App Name" (Sortable)                            │
│  │  ├─ Cell: "Date Submitted" (Sortable)                      │
│  │  ├─ Cell: "Score" (Sortable)                               │
│  │  ├─ Cell: "Certification"                                  │
│  │  └─ Cell: "Actions"                                        │
│  ├─ Table Row 1 (Hover state)                                 │
│  │  ├─ Cell: "MamaCare Plus"                                  │
│  │  ├─ Cell: "2025-05-28"                                     │
│  │  ├─ Cell: "92%" (Bold)                                     │
│  │  ├─ Cell: Gold Badge                                       │
│  │  └─ Cell: "View" link + "Download" icon                    │
│  ├─ Table Row 2 (Same structure)                              │
│  ├─ Table Row 3 (Same structure)                              │
│  ├─ Table Row 4 (Same structure)                              │
│  └─ Table Row 5 (Same structure)                              │
│                                                                  │
│  PAGINATION (Auto Layout Horizontal, Center, Gap: 8px)         │
│  ├─ Previous Button (Ghost, disabled if page 1)                │
│  ├─ Page 1 Button (Primary, small)                             │
│  ├─ Page 2 Button (Ghost, small)                               │
│  ├─ Page 3 Button (Ghost, small)                               │
│  ├─ Ellipsis                                                   │
│  ├─ Page 10 Button (Ghost, small)                              │
│  └─ Next Button (Ghost)                                        │
│                                                                  │
│  FOOTER METADATA (Auto Layout Horizontal, Justify Between)     │
│  ├─ Body Small: "Showing 10 of 24 evaluations"                │
│  └─ Body Small: "Rows per page: 10 ▼"                         │
└─────────────────────────────────────────────────────────────────┘
```

---

## ICON LIBRARY (Outline Style, 1.5px Stroke)

```
┌─────────────────────────────────────────────────────────────────┐
│                          ICON SET                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  NAVIGATION ICONS                                               │
│  ├─ Dashboard: Grid/Layout icon                                │
│  ├─ Evaluations: Document stack icon                           │
│  ├─ Reports: Chart/Bar graph icon                              │
│  ├─ Settings: Gear icon                                        │
│  └─ Logout: Door/Arrow icon                                    │
│                                                                  │
│  ACTION ICONS                                                   │
│  ├─ Download: Arrow down into tray                             │
│  ├─ Copy: Two overlapping documents                            │
│  ├─ Share: Node/Connection icon                                │
│  ├─ Upload: Arrow up from tray                                 │
│  ├─ Search: Magnifying glass                                   │
│  ├─ Filter: Funnel icon                                        │
│  ├─ Expand: Maximize/Arrows out                               │
│  ├─ Collapse: Minimize/Arrows in                              │
│  └─ Close: X/Cross                                             │
│                                                                  │
│  STATUS ICONS                                                   │
│  ├─ Complete: Checkmark (Green, filled)                        │
│  ├─ Partial: Warning triangle (Amber)                          │
│  ├─ Fail: X/Cross (Red)                                        │
│  ├─ In Progress: Spinner/Circular arrow (Black)                │
│  ├─ Pending: Clock (Gray)                                      │
│  └─ Info: Information circle                                   │
│                                                                  │
│  CERTIFICATION ICONS                                            │
│  ├─ Gold: Star outline + filled center                         │
│  ├─ Silver: Shield outline                                     │
│  ├─ Bronze: Shield outline (thinner)                           │
│  └─ Fail: Exclamation triangle                                 │
│                                                                  │
│  FILE ICONS                                                     │
│  ├─ PDF: Document with "PDF" text                              │
│  ├─ FHIR: Medical cross + brackets                             │
│  ├─ GitHub: GitHub logo (simplified)                           │
│  └─ Attachment: Paperclip                                      │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## MICRO-INTERACTIONS & ANIMATIONS

```
┌─────────────────────────────────────────────────────────────────┐
│                    INTERACTION SPECIFICATIONS                    │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  HOVER STATES                                                   │
│  ├─ Buttons: Background transition 0.2s ease                   │
│  ├─ Cards: Shadow increase + slight Y offset (0→4px)          │
│  ├─ Table Rows: Background to #FAFAFA                         │
│  └─ Links: Underline appears (0% to 100% width)               │
│                                                                  │
│  PAGE TRANSITIONS                                               │
│  ├─ Fade in: 0.3s ease                                        │
│  └─ Slide in from right: 0.3s ease (for modals)               │
│                                                                  │
│  LOADING STATES                                                 │
│  ├─ Skeleton screens for tables and cards                      │
│  ├─ Spinner animation (rotate 0-360 degrees, 1s linear)       │
│  └─ Progress bars: Animated width increase                     │
│                                                                  │
│  FEEDBACK TOASTS                                                │
│  ├─ Position: Top right, fixed                                │
│  ├─ Duration: 3 seconds                                        │
│  ├─ Success: Black background + check icon                     │
│  ├─ Error: Red background + X icon                             │
│  └─ Info: Dark gray background + info icon                     │
│                                                                  │
│  MODAL BEHAVIOR                                                 │
│  ├─ Backdrop: #000000 at 50% opacity                          │
│  ├─ Animation: Scale in from 95% + fade                       │
│  ├─ Close button: Top right corner                             │
│  └─ Escape key: Closes modal                                   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## RESPONSIVE BREAKPOINTS

```
┌─────────────────────────────────────────────────────────────────┐
│                     RESPONSIVE BREAKPOINTS                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  DESKTOP (Default)                                              │
│  ├─ Breakpoint: > 1280px                                       │
│  ├─ Layout: Sidebar visible, 3-4 column grids                  │
│  └─ Typography: Full scale                                     │
│                                                                  │
│  TABLET (1024px - 1280px)                                      │
│  ├─ Breakpoint: 1024px                                         │
│  ├─ Layout: Sidebar collapsible (hamburger)                    │
│  ├─ Grid: 2 columns                                            │
│  └─ Typography: Scale down by 2px                              │
│                                                                  │
│  MOBILE (768px - 1024px)                                       │
│  ├─ Breakpoint: 768px                                          │
│  ├─ Layout: Bottom navigation bar (replaces sidebar)           │
│  ├─ Grid: 1 column                                             │
│  ├─ Cards: Full width                                          │
│  └─ Typography: Scale down by 4px                              │
│                                                                  │
│  SMALL MOBILE (< 768px)                                        │
│  ├─ Breakpoint: 480px                                          │
│  ├─ Layout: Stacked everything                                 │
│  ├─ Tables: Horizontal scroll or card view                     │
│  └─ Padding: Reduce to 16px                                    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## DELIVERABLES FOR FIGMA

### Required Frames (6 total)
1. **Landing Page** - 1440 x 900
2. **Login Page** - 1440 x 900
3. **Developer Dashboard** - 1440 x 900
4. **Evaluation Status Page** - 1440 x 900
5. **Results Page** - Scrollable (1440 x 1200)
6. **Evaluations History** - 1440 x 900

### Required Components
- Button (Primary, Secondary, Ghost, Icon)
- Input (Text, Password, Textarea)
- Card (Default, Expandable)
- Certification Badge (Gold, Silver, Bronze, Fail)
- Progress Bar (Linear, Circular)
- Data Table (Header, Row, Cell)
- Navigation (Sidebar, Top Bar, Bottom Bar)
- Modal (Standard, Confirmation)
- Toast Notification
- Skeleton Loader
- Spinner
- Pagination

### Required Styles
- Color Styles (Grayscale + Semantic colors)
- Text Styles (Inter Tight + Friends Semi Bold)
- Effect Styles (Shadows 0-5)
- Grid Styles (Auto layout templates)

---

## DESIGN NOTES FOR FIGMA

1. **Auto Layout First**: Use Figma Auto Layout for all components to ensure responsive behavior
2. **Component Library**: Create Master Components for all UI elements before assembling pages
3. **Constraints**: Set appropriate constraints (Left/Right/Center/Scale) for responsive resizing
4. **Boolean Properties**: Use component properties for variants (button states, badge types)
5. **Naming Convention**: Use slash notation for organization (e.g., "Button/Primary/Default")
6. **Grid Setup**: Use 8px grid system (8, 16, 24, 32, 48px spacing)
7. **Text Styles**: Create and apply styles before typing content
8. **Color Variables**: Use color variables (not hex directly) for easy global changes

---

This extensive Figma prompt provides everything needed to create a professional, black-and-white UI for JWB Core with Inter Tight and Friends Semi Bold typography, no emojis, and complete component specifications.