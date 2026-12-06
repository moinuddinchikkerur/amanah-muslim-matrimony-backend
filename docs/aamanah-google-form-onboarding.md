# Aamanah MVP Google Form for First-Time Onboarding

This form is designed from the current profile and preference model in:

- `prisma/schema.prisma`
- `src/modules/profiles/profile.schema.ts`
- `src/modules/matches/matching-engine.ts`

The goal for MVP is to collect enough structured data to:

1. create a `Profile`
2. create `Preference`
3. move the user into the onboarding pipeline for payment, biodata, and matching

## Form Title

`Aamanah Matrimonial Onboarding Form`

## Form Description

`Assalamu alaikum. Please fill this form carefully for matrimonial onboarding with Aamanah. This information will be used to create your profile, understand your preferences, and begin the review and matching process.`

`You can fill this form as the candidate or as a parent/guardian on the candidate's behalf.`

## Recommended Form Structure

### Section 1: Basic Profile

- `Are you enrolling a groom or a bride?`
  - Type: Multiple choice
  - Required: Yes
  - Options: `Groom`, `Bride`
  - Backend: `gender`

- `Full name of candidate`
  - Type: Short answer
  - Required: Yes
  - Backend: `fullName`

- `Age`
  - Type: Short answer
  - Required: Yes
  - Validation: Number, minimum 18
  - Backend: `age`

- `Date of birth`
  - Type: Date
  - Required: No
  - Backend: `dateOfBirth`

- `Height`
  - Type: Short answer
  - Required: No
  - Help text: `Example: 5'6" or 168 cm`
  - Backend: `height`

- `Current city`
  - Type: Short answer
  - Required: Yes
  - Backend: `city`

- `Native place`
  - Type: Short answer
  - Required: No
  - Backend: `nativePlace`

### Section 2: Education and Background

- `Highest education`
  - Type: Dropdown
  - Required: Yes
  - Suggested options:
    - `B.E.`
    - `B.Tech`
    - `B.Sc`
    - `B.Com`
    - `MBA`
    - `M.Tech`
    - `Doctor`
    - `Other`
  - Backend: `education`

- `Profession`
  - Type: Short answer
  - Required: Yes
  - Suggested examples in help text: `Software Engineer, Doctor, Teacher, Business Analyst, Entrepreneur`
  - Backend: `profession`

- `Income range`
  - Type: Multiple choice
  - Required: No
  - Options:
    - `0-3L`
    - `3-6L`
    - `6-10L`
    - `10-15L`
    - `15-25L`
    - `25L+`
  - Backend: `incomeRange`

- `Marital status`
  - Type: Multiple choice
  - Required: Yes
  - Suggested options:
    - `Never married`
    - `Divorced`
    - `Widowed`
    - `Other`
  - Backend: `maritalStatus`

- `Community / Jamaat / subgroup`
  - Type: Short answer
  - Required: No
  - Backend: `community`

- `Religious practice`
  - Type: Multiple choice
  - Required: No
  - Suggested options:
    - `Practicing`
    - `Moderately practicing`
    - `Prefer not to say`
  - Backend: `religiousPractice`

- `Family summary`
  - Type: Paragraph
  - Required: No
  - Help text: `Briefly describe family background, values, and living situation.`
  - Backend: `familySummary`

### Section 3: Contact Details

- `Guardian / parent full name`
  - Type: Short answer
  - Required: No
  - Note: not currently stored in schema, but useful operationally

- `Guardian WhatsApp number`
  - Type: Short answer
  - Required: Yes
  - Validation: phone number
  - Help text: `Include country code. Example: +91XXXXXXXXXX`
  - Backend: `guardianPhone`

- `Candidate WhatsApp number`
  - Type: Short answer
  - Required: No
  - Validation: phone number
  - Help text: `Include country code if available`
  - Backend: `candidatePhone`

- `Who should Aamanah contact first?`
  - Type: Multiple choice
  - Required: Yes
  - Options:
    - `Parent / guardian`
    - `Candidate directly`
    - `Either is fine`
  - Note: not currently stored in schema, but useful for ops

### Section 4: Partner Preferences

- `Preferred age range`
  - Type: Two short answers
  - Required: Yes
  - Fields:
    - `Minimum preferred age`
    - `Maximum preferred age`
  - Validation: number, minimum 18
  - Backend: `preferredAgeMin`, `preferredAgeMax`

- `Preferred cities`
  - Type: Checkbox
  - Required: No
  - Suggested options:
    - `Bengaluru`
    - `Chennai`
    - `Hyderabad`
    - `Hubli`
    - `Mumbai`
    - `Open to other cities`
  - Backend: `preferredCities`

- `Preferred education`
  - Type: Checkbox
  - Required: No
  - Suggested options:
    - `B.E.`
    - `B.Tech`
    - `B.Sc`
    - `B.Com`
    - `MBA`
    - `M.Tech`
    - `Doctor`
    - `Open`
  - Backend: `preferredEducation`

- `Preferred professions`
  - Type: Checkbox
  - Required: No
  - Suggested options:
    - `Software Engineer`
    - `Doctor`
    - `Teacher`
    - `Business Analyst`
    - `Entrepreneur`
    - `Open`
  - Backend: `preferredProfessions`

- `Minimum preferred income range`
  - Type: Multiple choice
  - Required: No
  - Options:
    - `0-3L`
    - `3-6L`
    - `6-10L`
    - `10-15L`
    - `15-25L`
    - `25L+`
    - `Open`
  - Backend: `minimumIncomeRange`

- `Preferred community`
  - Type: Checkbox
  - Required: No
  - Suggested options:
    - `Sunni`
    - `Labbai`
    - `Open`
  - Backend: `preferredCommunities`

- `Religious preference in partner`
  - Type: Multiple choice
  - Required: No
  - Suggested options:
    - `Practicing`
    - `Moderately practicing`
    - `No specific preference`
  - Backend: `religiousPreference`

- `Preference on working after marriage`
  - Type: Multiple choice
  - Required: No
  - Suggested options:
    - `Flexible`
    - `Should continue working`
    - `Prefer not to work after marriage`
    - `Will discuss mutually`
  - Backend: `workingAfterMarriagePreference`

- `Relocation preference`
  - Type: Multiple choice
  - Required: No
  - Suggested options:
    - `Flexible`
    - `Must stay in current city`
    - `Open to relocate`
    - `Will discuss mutually`
  - Backend: `relocationPreference`

- `Deal breakers`
  - Type: Checkbox
  - Required: No
  - Options:
    - `City`
    - `Community`
    - `Religious`
    - `Income`
    - `None`
  - Backend: `dealBreakers`

### Section 5: Final Consent

- `Would you like Aamanah to create your biodata and begin review after submission?`
  - Type: Multiple choice
  - Required: Yes
  - Options:
    - `Yes`
    - `No, contact us first`

- `Consent`
  - Type: Checkbox
  - Required: Yes
  - Option:
    - `I confirm the information provided is accurate and I consent to Aamanah using it for matrimonial onboarding, review, and matching.`

## Notes For Operations

- Google Form submissions will include responder timestamps automatically.
- `Guardian / parent full name` and `Who should Aamanah contact first?` are not in the schema yet, but they are useful MVP operations fields.
- If you want the form to map directly into the API later, keep option labels stable.
- For matching consistency, keep income values exactly as:
  - `0-3L`
  - `3-6L`
  - `6-10L`
  - `10-15L`
  - `15-25L`
  - `25L+`

## MVP Recommendation

For the first launch, collect:

- all profile fields marked required above
- all preference fields except optional open-text extras
- consent

Do not ask for payment screenshot, biodata URL, or photo upload in this first form. Those belong in later onboarding steps in the current product flow.
