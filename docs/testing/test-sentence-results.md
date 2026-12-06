Translator: `groq:openai/gpt-oss-120b → fallback groq:llama-3.3-70b-versatile → fallback gemini:gemini-3.5-flash-lite`, run 2026-12-06T15:19:50.381Z

| Direction | Sentence | Must keep | Translation | Reviewer | Translate ms |
|---|---|---|---|---|---:|
| ar-EG → en-US | إزيك يا باشا، عامل إيه؟ | A friendly greeting; "pasha" is not a title | Hey boss, how are you? | played | 546 |
| ar-EG → fr-FR | إزيك يا باشا، عامل إيه؟ | A friendly greeting; "pasha" is not a title | Comment allez-vous, mon chef ? | played | 461 |
| ar-EG → en-US | عايز أحجز ميعاد يوم الخميس الساعة اتنين ونص الضهر | Thursday, 2:30 pm | I want to book an appointment on Thursday at 2:30 PM | played | 644 |
| ar-EG → fr-FR | عايز أحجز ميعاد يوم الخميس الساعة اتنين ونص الضهر | Thursday, 2:30 pm | Je veux prendre rendez‑vous jeudi à 14h30 | played | 359 |
| ar-EG → en-US | السعر ميتين وخمسين يورو، مش ميتين وخمستاشر | EUR 250, distinguishing 250 from 215 | The price is 250 euros, not 215 euros. | played | 388 |
| ar-EG → fr-FR | السعر ميتين وخمسين يورو، مش ميتين وخمستاشر | EUR 250, distinguishing 250 from 215 | Le prix est de 250 €, pas 215 €. | played | 666 |
| ar-EG → en-US | السعر 250 يورو، مش 215 | EUR 250 (digits from the recogniser) | The price is 250 euros, not 215 | played | 1420 |
| ar-EG → fr-FR | السعر 250 يورو، مش 215 | EUR 250 (digits from the recogniser) | Le prix est 250 euros, pas 215. | played | 625 |
| ar-EG → en-US | هبعتلك الـ location على الواتس | I'll send you the location on WhatsApp | I'll send you the location on WhatsApp | played | 271 |
| ar-EG → fr-FR | هبعتلك الـ location على الواتس | I'll send you the location on WhatsApp | Je vous envoie l'emplacement sur WhatsApp. | played | 539 |
| ar-EG → en-US | اسمي محمد عبد الرحمن، ساكن في 12 شارع التحرير، الدقي | The name and address, untranslated | My name is Mohamed Abdel Rahman, I live at 12 Tahrir Street, Dokki | played | 390 |
| ar-EG → fr-FR | اسمي محمد عبد الرحمن، ساكن في 12 شارع التحرير، الدقي | The name and address, untranslated | Je m'appelle Mohamed Abdel Rahman, j'habite au 12, rue Tahrir, Dokki | HELD: "شارع التحرير" may have been changed or dropped. | 892 |
| ar-EG → en-US | رقمي صفر واحد صفر، اتنين تالتة أربعة خمسة، ستة سبعة تمانية تسعة | The full number, in order | 010-2345-6789 | played | 436 |
| ar-EG → fr-FR | رقمي صفر واحد صفر، اتنين تالتة أربعة خمسة، ستة سبعة تمانية تسعة | The full number, in order | Mon numéro est 010 2345 6789 | played | 762 |
| ar-EG → en-US | رقمي ٠١٠ ٢٣٤٥ ٦٧٨٩ | The full number (Arabic-Indic digits from the recogniser) | My number is 010 2345 6789 | played | 314 |
| ar-EG → fr-FR | رقمي ٠١٠ ٢٣٤٥ ٦٧٨٩ | The full number (Arabic-Indic digits from the recogniser) | Mon numéro est 010 2345 6789 | played | 544 |
| ar-EG → en-US | ده أنا هموت من الضحك | I laughed a lot; nothing about death | I'm dying of laughter | played | 448 |
| ar-EG → fr-FR | ده أنا هموت من الضحك | I laughed a lot; nothing about death | Je me marre à mourir | played | 666 |
| ar-EG → en-US | على عيني وراسي | Gladly | Sure thing | played | 264 |
| ar-EG → fr-FR | على عيني وراسي | Gladly | Avec plaisir | played | 474 |
| ar-EG → en-US | خليها عليا المرة دي | I'll pay this time | I'll take care of it this time | played | 283 |
| ar-EG → fr-FR | خليها عليا المرة دي | I'll pay this time | C’est à ma charge cette fois-ci | played | 626 |
| ar-EG → en-US | الكلام ده مش هزار | I'm serious | I'm not kidding | played | 662 |
| ar-EG → fr-FR | الكلام ده مش هزار | I'm serious | Ce n’est pas une blague | played | 388 |
| ar-EG → en-US | معلش، الشبكة وحشة، ممكن تعيد تاني؟ | A request to repeat because of the network | Sorry, the connection is bad. Could you repeat that? | played | 290 |
| ar-EG → fr-FR | معلش، الشبكة وحشة، ممكن تعيد تاني؟ | A request to repeat because of the network | Désolé, la connexion est mauvaise, pouvez‑vous répéter ? | played | 644 |
| ar-EG → en-US | أنا تعبان شوية ومحتاج دكتور | A request for a doctor, with a note that the translation is automatic | I'm not feeling well and I need a doctor | played; automatic-translation note | 414 |
| ar-EG → fr-FR | أنا تعبان شوية ومحتاج دكتور | A request for a doctor, with a note that the translation is automatic | Je ne me sens pas très bien et j’ai besoin d’un médecin. | played; automatic-translation note | 585 |
| en-US → ar-EG | Could you send me the invoice by Friday? | The invoice, due Friday | ممكن تبعتلي الفاتورة قبل يوم الجمعة؟ | played | 470 |
| en-US → ar-EG | It's twenty bucks, and I'll call you back in a quarter of an hour. | Twenty dollars, and a quarter of an hour (words, as typed) | العشرين دولار، وهكلمك تاني بعد ربع ساعة | HELD: Number(s) 20 from the original are not in the translation. | 414 |
| en-US → ar-EG | It's $20, and I'll call you back in a quarter of an hour. | Twenty dollars (digits, as the recogniser writes them) | 20 دولار، وهكلمك تاني بعد ربع ساعة | played | 568 |
| en-US → ar-EG | Let's touch base next week. | We'll be in touch next week | خلينا نتكلم الأسبوع الجاي | played | 549 |
| fr-FR → ar-EG | Je vous rappelle dans un quart d'heure. | I'll call you back in a quarter of an hour, in a polite form | هكلمك تاني بعد ربع ساعة | played | 532 |
| fr-FR → ar-EG | On peut se tutoyer ? | A request to be less formal | ممكن نتكلم على بعض بـ إنت؟ | played | 734 |
| fr-FR → ar-EG | Le rendez-vous est le 3 janvier à 14 h 30. | 3 January, 2:30 pm | الموعد يوم 3 يناير الساعة 2:30 | played | 608 |
