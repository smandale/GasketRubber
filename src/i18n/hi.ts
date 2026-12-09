import type { Dictionary } from "./en";

/** Hindi strings — TODO_CONFIRM for native review */
export const hi: Dictionary = {
  brand: "सील्स और गैसकेट्स इंटेलिजेंट सिलेक्शन पोर्टल", // TODO_CONFIRM
  sample_banner: "नमूना डेटा, वास्तविक उत्पाद नहीं", // TODO_CONFIRM
  seed_catalogue_button: "कैटलॉग एक बार लोड करें", // TODO_CONFIRM
  seed_catalogue_loading: "कैटलॉग लोड हो रहा है…", // TODO_CONFIRM
  seed_catalogue_done:
    "कैटलॉग लोड: {total} पंक्तियाँ ({synth} चिह्नित, {images} छवियों के साथ)", // TODO_CONFIRM
  seed_catalogue_already: "कैटलॉग पहले से लोड: {total} पंक्तियाँ", // TODO_CONFIRM
  seed_catalogue_error: "कैटलॉग लोड नहीं हुआ। फिर कोशिश करें।", // TODO_CONFIRM
  finder_placeholder: "आकार लिखें, जैसे ऑइल सील ३५ x ५५ x ७", // TODO_CONFIRM
  search: "आकार तैयार करें", // TODO_CONFIRM
  search_sizes: "इन आकारों से खोजें", // TODO_CONFIRM
  mic_idle: "माइक", // TODO_CONFIRM
  mic_stop: "रोकें", // TODO_CONFIRM
  mic_listening: "सुन रहा है…", // TODO_CONFIRM
  mic_listening_in: "{lang} में सुन रहा है", // TODO_CONFIRM
  mic_silence_hint: "५ सेकंड की चुप्पी के बाद रुकता है", // TODO_CONFIRM
  speak_in: "बोलें:", // TODO_CONFIRM — unused on buyer mic
  mic_lang_hint: "", // removed: buyer no longer picks input language first
  change_detected_lang: "बदलें", // TODO_CONFIRM
  mic_processing: "प्रोसेस हो रहा है…", // TODO_CONFIRM
  mic_error: "माइक त्रुटि", // TODO_CONFIRM
  mic_unsupported: "इस ब्राउज़र में आवाज़ समर्थित नहीं है। कृपया आकार लिखें।", // TODO_CONFIRM
  mic_permission: "माइक्रोफ़ोन अनुमति नहीं मिली। कृपया आकार लिखें।", // TODO_CONFIRM
  mic_permission_help:
    "Android Chrome: एड्रेस बार में ताला आइकन → Permissions → Microphone → Allow, फिर रीलोड करें। iPhone Safari: Settings → Safari → Microphone (या साइट के AA मेनू → Website Settings) → Allow, फिर रीलोड करें। आप आकार लिख भी सकते हैं।", // TODO_CONFIRM
  mic_no_speech_engine:
    "इस ब्राउज़र में आवाज़ सुनना उपलब्ध नहीं है। कृपया बॉक्स में आकार लिखें।", // TODO_CONFIRM
  mic_network: "स्पीच पहचान में नेटवर्क त्रुटि। कृपया आकार लिखें।", // TODO_CONFIRM
  mic_no_speech: "आवाज़ नहीं सुनी गई। फिर कोशिश करें या लिखें।", // TODO_CONFIRM
  mic_audio_capture: "माइक्रोफ़ोन नहीं मिला। कृपया आकार लिखें।", // TODO_CONFIRM
  mic_language_not_supported: "यह भाषा यहाँ समर्थित नहीं है। दूसरा ब्राउज़र आज़माएँ या लिखें।", // TODO_CONFIRM
  mic_missed_hint: "समझ नहीं आया। फिर कोशिश करें या आकार लिखें।", // TODO_CONFIRM
  mic_lang_mismatch_hint:
    "लगता है आप हिंदी या मराठी बोल रहे हैं। नीचे भाषा की पुष्टि कर सकते हैं।", // TODO_CONFIRM
  privacy_notice:
    "बोलचाल आपके ब्राउज़र की स्पीच सेवा द्वारा प्रोसेस होती है। निजी बातें न कहें।", // TODO_CONFIRM
  mic_type_hint: "इस ब्राउज़र में आवाज़ उपलब्ध नहीं है। ऊपर बॉक्स में आकार लिखें।", // TODO_CONFIRM
  mic_size_tip:
    "सुझाव: आकार अंग्रेज़ी में या अंक-दर-अंक बोलें, जैसे 'thirty five by fifty five by seven'।", // TODO_CONFIRM
  ask_input_language: "यह कौन सी भाषा थी? हिंदी, मराठी या English चुनें।", // TODO_CONFIRM
  speak_again_in: "समझ नहीं आया? फिर कोशिश करें", // TODO_CONFIRM
  please_give_width: "कृपया चौड़ाई बताएँ", // TODO_CONFIRM
  voice_consent_notice:
    "इस परीक्षण में आपका वॉइस क्लिप ट्रांसक्रिप्शन के लिए Google की सेवा को भेजा जाता है। निजी बातें न कहें। आप लिख भी सकते हैं।", // TODO_CONFIRM
  voice_consent_accept: "वॉइस क्लिप जारी रखें", // TODO_CONFIRM
  voice_consent_decline: "टाइप या ब्राउज़र माइक उपयोग करें", // TODO_CONFIRM
  voice_audio_listening_hint: "सुन रहा है - समाप्त होने पर Stop दबाएँ", // TODO_CONFIRM
  voice_audio_reading: "आपका वाक्य पढ़ा जा रहा है…", // TODO_CONFIRM
  voice_audio_busy_fallback: "वॉइस पढ़ना व्यस्त है। ब्राउज़र माइक पर स्विच कर रहे हैं।", // TODO_CONFIRM
  voice_audio_test_banner: "आंतरिक परीक्षण: वॉइस क्लिप Google (मुफ़्त स्तर) को भेजे जाते हैं", // TODO_CONFIRM
  unclear_please_type: "हम समझ नहीं पाए: {words}। कृपया वे आकार लिखें।", // TODO_CONFIRM
  understood_sentence_as: "हमने आपका वाक्य इस रूप में समझा: {lang}", // TODO_CONFIRM
  mixed_language_note: "मिश्रित शब्द मिले; हमने मार्कर भाषा ली।", // TODO_CONFIRM
  display_lang_hint: "पेज लेबल", // TODO_CONFIRM
  transcript_label: "ट्रांसक्रिप्ट (संपादन योग्य)", // TODO_CONFIRM
  understood_prefix: "हमने समझा:", // TODO_CONFIRM
  understood_suffix: "क्या यह सही है?", // TODO_CONFIRM
  missing_slot_note: "अनुपस्थित: {slots}।", // TODO_CONFIRM
  could_not_read_sizes:
    "हम आकार नहीं पढ़ सके। कृपया बॉक्स में लिखें, या फिर से बोलें।", // TODO_CONFIRM
  unclear_ignored: "हमने '{token}' सुना और अनदेखा किया, क्योंकि यह मान्य आकार नहीं है।", // TODO_CONFIRM
  field_id: "ID (मिमी)", // TODO_CONFIRM
  field_od: "OD (मिमी)", // TODO_CONFIRM
  field_width: "चौड़ाई (मिमी)", // TODO_CONFIRM
  label_id: "ID", // TODO_CONFIRM
  label_od: "OD", // TODO_CONFIRM
  label_width: "चौड़ाई", // TODO_CONFIRM
  conversion_heading: "पुष्टि के लिए इकाई परिवर्तन", // TODO_CONFIRM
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
  example_partial_roman: "Oil seal by panchawan (बाकी दोन पूछें)", // TODO_CONFIRM
  example_mr_sentence: "mala oil seal hawe ahet ani size ahe 35 by 55 by 7", // TODO_CONFIRM
  example_hi_sentence: "mujhe oil seal chahiye aur size hai 35 by 55 by 7", // TODO_CONFIRM
  examples_heading: "उदाहरण", // TODO_CONFIRM
  ignored_words: "नज़रअंदाज़ शब्द: {words}", // TODO_CONFIRM
  multiple_runs_ask: "एक से अधिक आकार मिले। आप कौन सा चाहते हैं?", // TODO_CONFIRM
  multiple_runs_pick: "{sizes} उपयोग करें", // TODO_CONFIRM
  slot_source_label: "'{label}' से", // TODO_CONFIRM
  slot_source_order: "क्रम से, कृपया पुष्टि करें", // TODO_CONFIRM
  slot_source_none: "नहीं दिया", // TODO_CONFIRM
  please_confirm_note: "खोज से पहले इन आकारों की पुष्टि करें।", // TODO_CONFIRM
  which_dimension: "{value} कौन सा आयाम है: ID, OD, या चौड़ाई?", // TODO_CONFIRM
  which_dimension_assign: "{slot} के रूप में सेट करें", // TODO_CONFIRM
  not_understood: "हम समझ नहीं पाए: {words}", // TODO_CONFIRM
  extras_material: "सामग्री: {value}", // TODO_CONFIRM
  extras_profile: "प्रोफ़ाइल: {value}", // TODO_CONFIRM
  sizes_card_heading: "आकार", // TODO_CONFIRM
  ai_assisted_note: "AI-सहायता से पढ़ा गया, कृपया पुष्टि करें", // TODO_CONFIRM
  ai_conflict_note:
    "स्वचालित पढ़ने में असहमति मिली। कृपया बॉक्स में आकार लिखें।", // TODO_CONFIRM
  could_not_read_fallback:
    "हम आकार नहीं पढ़ सके। कृपया बॉक्स में लिखें, या फिर से बोलें।", // TODO_CONFIRM
  ask_heading: "और जानकारी चाहिए", // TODO_CONFIRM
  missing_prefix: "अनुपस्थित", // TODO_CONFIRM
  not_specified: "Not specified",
  state_exact: "सटीक आयामी मिलान", // TODO_CONFIRM
  state_verified: "सत्यापित विकल्प", // TODO_CONFIRM
  state_candidate: "समीक्षा के लिए उम्मीदवार", // TODO_CONFIRM
  state_none: "कोई पुष्ट मिलान नहीं", // TODO_CONFIRM
  not_confirmed_fit: "NOT a confirmed fit",
  checklist_heading: "सत्यापन सूची", // TODO_CONFIRM
  "checklist.verify_material": "सामग्री की जाँच करें", // TODO_CONFIRM
  "checklist.verify_temperature": "तापमान सीमा की जाँच करें", // TODO_CONFIRM
  "checklist.verify_fluid": "तरल अनुकूलता की जाँच करें", // TODO_CONFIRM
  "checklist.verify_speed": "गति सीमा की जाँच करें", // TODO_CONFIRM
  "checklist.verify_pressure": "दबाव सीमा की जाँच करें", // TODO_CONFIRM
  action_technical_review: "तकनीकी समीक्षा माँगें", // TODO_CONFIRM
  action_request_quote: "कोट माँगें", // TODO_CONFIRM
  action_sourcing_request: "स्रोत अनुरोध", // TODO_CONFIRM
  action_callback: "कॉलबैक माँगें", // TODO_CONFIRM
  action_verify_checklist: "सूची पूरी करें", // TODO_CONFIRM
  differences: "अंतर", // TODO_CONFIRM
  evidence: "प्रमाण", // TODO_CONFIRM
  searching: "खोज जारी…", // TODO_CONFIRM
  "ask.missing_dimension": "कृपया अनुपस्थित आयाम दें।", // TODO_CONFIRM
  "ask.please_give_width": "कृपया चौड़ाई बताएँ", // TODO_CONFIRM
  image_illustration_label: "चित्रण (AI-जनित, निर्माता फोटो नहीं)", // TODO_CONFIRM
  "result.exact_match": "सटीक मिलान मिला। उपयोग से पहले कार्य जाँचें।", // TODO_CONFIRM
  "result.verified_alternative": "भेद सहित सत्यापित विकल्प।", // TODO_CONFIRM
  "result.candidate_for_review": "उम्मीदवारों को तकनीकी समीक्षा चाहिए।", // TODO_CONFIRM
  "result.no_confirmed_match": "कोई पुष्ट मिलान नहीं। कोट, स्रोत या कॉलबैक माँगें।", // TODO_CONFIRM
};
