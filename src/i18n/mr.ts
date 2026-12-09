import type { Dictionary } from "./en";

/** Marathi strings — TODO_CONFIRM for native review */
export const mr: Dictionary = {
  brand: "सील्स आणि गॅस्केट्स इंटेलिजेंट सिलेक्शन पोर्टल", // TODO_CONFIRM
  sample_banner: "नमुना डेटा, खरे उत्पादने नाहीत", // TODO_CONFIRM
  seed_catalogue_button: "कॅटलॉग एकदा लोड करा", // TODO_CONFIRM
  seed_catalogue_loading: "कॅटलॉग लोड होत आहे…", // TODO_CONFIRM
  seed_catalogue_done:
    "कॅटलॉग लोड: {total} ओळी ({synth} चिन्हांकित, {images} प्रतिमांसह)", // TODO_CONFIRM
  seed_catalogue_already: "कॅटलॉग आधीच लोड: {total} ओळी", // TODO_CONFIRM
  seed_catalogue_error: "कॅटलॉग लोड अयशस्वी. पुन्हा प्रयत्न करा.", // TODO_CONFIRM
  finder_placeholder: "आकार लिहा, उदा. ऑइल सील ३५ x ५५ x ७", // TODO_CONFIRM
  search: "आकार तयार करा", // TODO_CONFIRM
  search_sizes: "या आकारांनी शोधा", // TODO_CONFIRM
  mic_idle: "माइक", // TODO_CONFIRM
  mic_stop: "थांबा", // TODO_CONFIRM
  mic_listening: "ऐकत आहे…", // TODO_CONFIRM
  mic_listening_in: "{lang} मध्ये ऐकत आहे", // TODO_CONFIRM
  mic_silence_hint: "५ सेकंदांच्या शांततेनंतर थांबते", // TODO_CONFIRM
  speak_in: "बोला:", // TODO_CONFIRM — unused on buyer mic
  mic_lang_hint: "", // removed: buyer no longer picks input language first
  change_detected_lang: "बदला", // TODO_CONFIRM
  mic_processing: "प्रक्रिया सुरू…", // TODO_CONFIRM
  mic_error: "माइक त्रुटी", // TODO_CONFIRM
  mic_unsupported: "या ब्राउझरमध्ये आवाज समर्थित नाही. कृपया आकार लिहा.", // TODO_CONFIRM
  mic_permission: "मायक्रोफोन परवानगी नाकारली. कृपया आकार लिहा.", // TODO_CONFIRM
  mic_permission_help:
    "Android Chrome: अॅड्रेस बारमधील कुलूप चिन्ह → Permissions → Microphone → Allow, नंतर रीलोड करा. iPhone Safari: Settings → Safari → Microphone (किंवा साइटच्या AA मेनू → Website Settings) → Allow, नंतर रीलोड करा. तुम्ही आकार लिहूही शकता.", // TODO_CONFIRM
  mic_no_speech_engine:
    "या ब्राउझरमध्ये आवाज ऐकणे उपलब्ध नाही. कृपया बॉक्समध्ये आकार लिहा.", // TODO_CONFIRM
  mic_network: "स्पीच ओळखीत नेटवर्क त्रुटी. कृपया आकार लिहा.", // TODO_CONFIRM
  mic_no_speech: "आवाज ऐकू आला नाही. पुन्हा प्रयत्न करा किंवा लिहा.", // TODO_CONFIRM
  mic_audio_capture: "मायक्रोफोन सापडला नाही. कृपया आकार लिहा.", // TODO_CONFIRM
  mic_language_not_supported: "ही भाषा येथे समर्थित नाही. दुसरा ब्राउझर वापरा किंवा लिहा.", // TODO_CONFIRM
  mic_missed_hint: "समजले नाही. पुन्हा प्रयत्न करा किंवा आकार लिहा.", // TODO_CONFIRM
  mic_lang_mismatch_hint:
    "तुम्ही हिंदी किंवा मराठी बोलत आहात असे वाटते. खाली भाषा निश्चित करू शकता.", // TODO_CONFIRM
  privacy_notice:
    "बोलणे तुमच्या ब्राउझरच्या स्पीच सेवेद्वारे प्रक्रिया होते. खाजगी गोष्टी बोलू नका.", // TODO_CONFIRM
  mic_type_hint: "या ब्राउझरमध्ये आवाज उपलब्ध नाही. वरच्या बॉक्समध्ये आकार लिहा.", // TODO_CONFIRM
  mic_size_tip:
    "टीप: आकार इंग्रजीत किंवा अंक-दर-अंक बोला, उदा. 'thirty five by fifty five by seven'.", // TODO_CONFIRM
  ask_input_language: "ती कोणती भाषा होती? हिंदी, मराठी किंवा English निवडा.", // TODO_CONFIRM
  speak_again_in: "समजले नाही? पुन्हा प्रयत्न करा", // TODO_CONFIRM
  please_give_width: "कृपया रुंदी सांगा", // TODO_CONFIRM
  voice_consent_notice:
    "या चाचणीत तुमचा व्हॉइस क्लिप ट्रान्सक्रिप्शनसाठी Google च्या सेवेकडे पाठवला जातो. खाजगी गोष्टी बोलू नका. तुम्ही लिहूही शकता.", // TODO_CONFIRM
  voice_consent_accept: "व्हॉइस क्लिप सुरू ठेवा", // TODO_CONFIRM
  voice_consent_decline: "टाइप किंवा ब्राउझर माइक वापरा", // TODO_CONFIRM
  voice_audio_listening_hint: "ऐकत आहे - संपल्यावर Stop दाबा", // TODO_CONFIRM
  voice_audio_reading: "तुमचे वाक्य वाचले जात आहे…", // TODO_CONFIRM
  voice_audio_busy_fallback: "व्हॉइस वाचन व्यस्त आहे. ब्राउझर माइकवर बदलत आहोत.", // TODO_CONFIRM
  voice_audio_test_banner: "अंतर्गत चाचणी: व्हॉइस क्लिप Google (मोफत स्तर) कडे पाठवले जातात", // TODO_CONFIRM
  unclear_please_type: "आम्हाला समजले नाही: {words}. कृपया ते आकार लिहा.", // TODO_CONFIRM
  understood_sentence_as: "आम्ही तुमचे वाक्य असे समजलो: {lang}", // TODO_CONFIRM
  mixed_language_note: "मिश्र शब्द आढळले; आम्ही मार्कर भाषा घेतली.", // TODO_CONFIRM
  display_lang_hint: "पृष्ठ लेबल्स", // TODO_CONFIRM
  transcript_label: "ट्रान्सक्रिप्ट (संपादनयोग्य)", // TODO_CONFIRM
  understood_prefix: "आम्ही समजलो:", // TODO_CONFIRM
  understood_suffix: "हे बरोबर आहे का?", // TODO_CONFIRM
  missing_slot_note: "गहाळ: {slots}.", // TODO_CONFIRM
  could_not_read_sizes:
    "आम्ही आकार वाचू शकलो नाही. कृपया बॉक्समध्ये लिहा, किंवा पुन्हा बोला.", // TODO_CONFIRM
  unclear_ignored: "आम्ही '{token}' ऐकले आणि दुर्लक्ष केले, कारण तो वैध आकार नाही.", // TODO_CONFIRM
  field_id: "ID (मिमी)", // TODO_CONFIRM
  field_od: "OD (मिमी)", // TODO_CONFIRM
  field_width: "रुंदी (मिमी)", // TODO_CONFIRM
  label_id: "ID", // TODO_CONFIRM
  label_od: "OD", // TODO_CONFIRM
  label_width: "रुंदी", // TODO_CONFIRM
  conversion_heading: "पुष्टीसाठी एकक रूपांतर", // TODO_CONFIRM
  lang_en: "English",
  lang_hi: "हिंदी",
  lang_mr: "मराठी",
  lang_unknown: "अज्ञात", // TODO_CONFIRM
  example_en: "oil seal 35 x 55 x 7",
  example_hi: "ऑइल सील ३५ x ५५ x ७", // TODO_CONFIRM
  example_mr: "ऑइल सील ३५ x ५५ x ७", // TODO_CONFIRM
  example_labeled: "ID 35 OD 55 width 7",
  example_spaces: "35 55 7",
  example_mr_words: "पस्तीस बाय पंचावन्न बाय सात", // TODO_CONFIRM
  example_partial_roman: "Oil seal by panchawan (उरलेले दोन विचारा)", // TODO_CONFIRM
  example_mr_sentence: "mala oil seal hawe ahet ani size ahe 35 by 55 by 7", // TODO_CONFIRM
  example_hi_sentence: "mujhe oil seal chahiye aur size hai 35 by 55 by 7", // TODO_CONFIRM
  examples_heading: "उदाहरणे", // TODO_CONFIRM
  ignored_words: "दुर्लक्षित शब्द: {words}", // TODO_CONFIRM
  multiple_runs_ask: "एकपेक्षा जास्त आकार सापडले. तुम्हाला कोणता हवा?", // TODO_CONFIRM
  multiple_runs_pick: "{sizes} वापरा", // TODO_CONFIRM
  slot_source_label: "'{label}' मधून", // TODO_CONFIRM
  slot_source_order: "क्रमाने, कृपया पुष्टी करा", // TODO_CONFIRM
  slot_source_none: "दिलेले नाही", // TODO_CONFIRM
  please_confirm_note: "शोधण्यापूर्वी हे आकार पुष्ट करा.", // TODO_CONFIRM
  which_dimension: "{value} कोणते परिमाण आहे: ID, OD, किंवा रुंदी?", // TODO_CONFIRM
  which_dimension_assign: "{slot} म्हणून सेट करा", // TODO_CONFIRM
  not_understood: "आम्हाला समजले नाही: {words}", // TODO_CONFIRM
  extras_material: "साहित्य: {value}", // TODO_CONFIRM
  extras_profile: "प्रोफाइल: {value}", // TODO_CONFIRM
  sizes_card_heading: "आकार", // TODO_CONFIRM
  ai_assisted_note: "AI-सहाय्याने वाचले, कृपया पुष्टी करा", // TODO_CONFIRM
  ai_conflict_note:
    "आपोआप वाचण्यात मतभेद आढळले. कृपया बॉक्समध्ये आकार लिहा.", // TODO_CONFIRM
  could_not_read_fallback:
    "आम्ही आकार वाचू शकलो नाही. कृपया बॉक्समध्ये लिहा, किंवा पुन्हा बोला.", // TODO_CONFIRM
  ask_heading: "अधिक माहिती हवी", // TODO_CONFIRM
  missing_prefix: "गहाळ", // TODO_CONFIRM
  not_specified: "Not specified",
  state_exact: "अचूक परिमाण जुळणी", // TODO_CONFIRM
  state_verified: "पडताळलेला पर्याय", // TODO_CONFIRM
  state_candidate: "पुनरावलोकनासाठी उमेदवार", // TODO_CONFIRM
  state_none: "पुष्ट जुळणी नाही", // TODO_CONFIRM
  not_confirmed_fit: "NOT a confirmed fit",
  checklist_heading: "पडताळणी यादी", // TODO_CONFIRM
  "checklist.verify_material": "साहित्य तपासा", // TODO_CONFIRM
  "checklist.verify_temperature": "तापमान मर्यादा तपासा", // TODO_CONFIRM
  "checklist.verify_fluid": "द्रव सुसंगतता तपासा", // TODO_CONFIRM
  "checklist.verify_speed": "वेग मर्यादा तपासा", // TODO_CONFIRM
  "checklist.verify_pressure": "दाब मर्यादा तपासा", // TODO_CONFIRM
  action_technical_review: "तांत्रिक पुनरावलोकन मागा", // TODO_CONFIRM
  action_request_quote: "कोट मागा", // TODO_CONFIRM
  action_sourcing_request: "स्रोत विनंती", // TODO_CONFIRM
  action_callback: "कॉलबॅक मागा", // TODO_CONFIRM
  action_verify_checklist: "यादी पूर्ण करा", // TODO_CONFIRM
  differences: "फरक", // TODO_CONFIRM
  evidence: "पुरावा", // TODO_CONFIRM
  searching: "शोध सुरू…", // TODO_CONFIRM
  "ask.missing_dimension": "कृपया गहाळ परिमाण द्या.", // TODO_CONFIRM
  "ask.please_give_width": "कृपया रुंदी सांगा", // TODO_CONFIRM
  image_illustration_label: "चित्रण (AI-निर्मित, निर्माता फोटो नाही)", // TODO_CONFIRM
  "result.exact_match": "अचूक जुळणी सापडली. वापरापूर्वी कार्य तपासा.", // TODO_CONFIRM
  "result.verified_alternative": "फरकांसह पडताळलेले पर्याय.", // TODO_CONFIRM
  "result.candidate_for_review": "उमेदवारांना तांत्रिक पुनरावलोकन हवे.", // TODO_CONFIRM
  "result.no_confirmed_match": "पुष्ट जुळणी नाही. कोट, स्रोत किंवा कॉलबॅक मागा.", // TODO_CONFIRM
};
