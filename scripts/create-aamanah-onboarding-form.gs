function createAamanahOnboardingForm() {
  var form = FormApp.create("Aamanah Matrimonial Onboarding Form");

  form.setDescription(
    "Assalamu alaikum. Please fill this form carefully for matrimonial onboarding with Aamanah. " +
      "This information will be used to create your profile, understand your preferences, and begin the review and matching process.\n\n" +
      "You can fill this form as the candidate or as a parent/guardian on the candidate's behalf."
  );
  form.setCollectEmail(false);
  form.setProgressBar(true);
  form.setAcceptingResponses(true);

  var phoneValidation = FormApp.createTextValidation()
    .requireTextMatchesPattern("^\\+?[0-9 ()-]{8,20}$")
    .setHelpText("Enter a valid phone number, preferably with country code.")
    .build();

  var ageValidation = FormApp.createTextValidation()
    .requireNumberGreaterThanOrEqualTo(18)
    .setHelpText("Age must be 18 or above.")
    .build();

  form.addSectionHeaderItem().setTitle("Section 1: Basic Profile");

  form
    .addMultipleChoiceItem()
    .setTitle("Are you enrolling a groom or a bride?")
    .setChoiceValues(["Groom", "Bride"])
    .setRequired(true);

  form.addTextItem().setTitle("Full name of candidate").setRequired(true);

  form
    .addTextItem()
    .setTitle("Age")
    .setValidation(ageValidation)
    .setRequired(true);

  form.addDateItem().setTitle("Date of birth").setRequired(false);

  form
    .addTextItem()
    .setTitle("Height")
    .setHelpText("Example: 5'6\" or 168 cm")
    .setRequired(false);

  form.addTextItem().setTitle("Current city").setRequired(true);
  form.addTextItem().setTitle("Native place").setRequired(false);

  form.addPageBreakItem().setTitle("Section 2: Education and Background");

  form
    .addListItem()
    .setTitle("Highest education")
    .setChoiceValues(["B.E.", "B.Tech", "B.Sc", "B.Com", "MBA", "M.Tech", "Doctor", "Other"])
    .setRequired(true);

  form
    .addTextItem()
    .setTitle("Profession")
    .setHelpText("Examples: Software Engineer, Doctor, Teacher, Business Analyst, Entrepreneur")
    .setRequired(true);

  form
    .addMultipleChoiceItem()
    .setTitle("Income range")
    .setChoiceValues(["0-3L", "3-6L", "6-10L", "10-15L", "15-25L", "25L+"])
    .setRequired(false);

  form
    .addMultipleChoiceItem()
    .setTitle("Marital status")
    .setChoiceValues(["Never married", "Divorced", "Widowed", "Other"])
    .setRequired(true);

  form.addTextItem().setTitle("Community / Jamaat / subgroup").setRequired(false);

  form
    .addMultipleChoiceItem()
    .setTitle("Religious practice")
    .setChoiceValues(["Practicing", "Moderately practicing", "Prefer not to say"])
    .setRequired(false);

  form
    .addParagraphTextItem()
    .setTitle("Family summary")
    .setHelpText("Briefly describe family background, values, and living situation.")
    .setRequired(false);

  form.addPageBreakItem().setTitle("Section 3: Contact Details");

  form.addTextItem().setTitle("Guardian / parent full name").setRequired(false);

  form
    .addTextItem()
    .setTitle("Guardian WhatsApp number")
    .setValidation(phoneValidation)
    .setHelpText("Include country code. Example: +91XXXXXXXXXX")
    .setRequired(true);

  form
    .addTextItem()
    .setTitle("Candidate WhatsApp number")
    .setValidation(phoneValidation)
    .setHelpText("Include country code if available")
    .setRequired(false);

  form
    .addMultipleChoiceItem()
    .setTitle("Who should Aamanah contact first?")
    .setChoiceValues(["Parent / guardian", "Candidate directly", "Either is fine"])
    .setRequired(true);

  form.addPageBreakItem().setTitle("Section 4: Partner Preferences");

  form
    .addTextItem()
    .setTitle("Minimum preferred age")
    .setValidation(ageValidation)
    .setRequired(true);

  form
    .addTextItem()
    .setTitle("Maximum preferred age")
    .setValidation(ageValidation)
    .setRequired(true);

  form
    .addCheckboxItem()
    .setTitle("Preferred cities")
    .setChoiceValues([
      "Bengaluru",
      "Chennai",
      "Hyderabad",
      "Hubli",
      "Mumbai",
      "Open to other cities"
    ])
    .setRequired(false);

  form
    .addCheckboxItem()
    .setTitle("Preferred education")
    .setChoiceValues(["B.E.", "B.Tech", "B.Sc", "B.Com", "MBA", "M.Tech", "Doctor", "Open"])
    .setRequired(false);

  form
    .addCheckboxItem()
    .setTitle("Preferred professions")
    .setChoiceValues([
      "Software Engineer",
      "Doctor",
      "Teacher",
      "Business Analyst",
      "Entrepreneur",
      "Open"
    ])
    .setRequired(false);

  form
    .addMultipleChoiceItem()
    .setTitle("Minimum preferred income range")
    .setChoiceValues(["0-3L", "3-6L", "6-10L", "10-15L", "15-25L", "25L+", "Open"])
    .setRequired(false);

  form
    .addCheckboxItem()
    .setTitle("Preferred community")
    .setChoiceValues(["Sunni", "Labbai", "Open"])
    .setRequired(false);

  form
    .addMultipleChoiceItem()
    .setTitle("Religious preference in partner")
    .setChoiceValues(["Practicing", "Moderately practicing", "No specific preference"])
    .setRequired(false);

  form
    .addMultipleChoiceItem()
    .setTitle("Preference on working after marriage")
    .setChoiceValues([
      "Flexible",
      "Should continue working",
      "Prefer not to work after marriage",
      "Will discuss mutually"
    ])
    .setRequired(false);

  form
    .addMultipleChoiceItem()
    .setTitle("Relocation preference")
    .setChoiceValues([
      "Flexible",
      "Must stay in current city",
      "Open to relocate",
      "Will discuss mutually"
    ])
    .setRequired(false);

  form
    .addCheckboxItem()
    .setTitle("Deal breakers")
    .setChoiceValues(["City", "Community", "Religious", "Income", "None"])
    .setRequired(false);

  form.addPageBreakItem().setTitle("Section 5: Final Consent");

  form
    .addMultipleChoiceItem()
    .setTitle("Would you like Aamanah to create your biodata and begin review after submission?")
    .setChoiceValues(["Yes", "No, contact us first"])
    .setRequired(true);

  form
    .addCheckboxItem()
    .setTitle("Consent")
    .setChoiceValues([
      "I confirm the information provided is accurate and I consent to Aamanah using it for matrimonial onboarding, review, and matching."
    ])
    .setRequired(true);

  Logger.log("Edit URL: " + form.getEditUrl());
  Logger.log("Published URL: " + form.getPublishedUrl());
}
