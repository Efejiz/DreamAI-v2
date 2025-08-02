// DreamAI - AI-Powered Dream Interpreter and Visualizer
// Main JavaScript functionality

class DreamAI {
    constructor() {
        this.dreamJournal = JSON.parse(localStorage.getItem('dreamJournal')) || [];
        this.initializeApp();
    }

    initializeApp() {
        this.bindEvents();
        this.loadJournal();
        this.createStars();
        this.initializeTheme();
    }

    bindEvents() {
        const analyzeBtn = document.getElementById('analyzeBtn');
        const dreamInput = document.getElementById('dreamText');
        const saveBtn = document.getElementById('saveToJournal');
        const clearBtn = document.getElementById('clearJournal');
        const themeToggleBtn = document.getElementById('themeToggleBtn');
        const newAnalysisBtn = document.getElementById('newAnalysisBtn');
        const toggleJournal = document.getElementById('toggleJournal');

        analyzeBtn.addEventListener('click', () => this.analyzeDream());
        if (saveBtn) saveBtn.addEventListener('click', () => this.saveDream());
        if (clearBtn) clearBtn.addEventListener('click', () => this.clearJournal());
        if (themeToggleBtn) themeToggleBtn.addEventListener('click', () => this.toggleTheme());
        if (newAnalysisBtn) newAnalysisBtn.addEventListener('click', () => this.newAnalysis());
        if (toggleJournal) toggleJournal.addEventListener('click', () => this.toggleJournalView());



        // Enter key to analyze
        dreamInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && e.ctrlKey) {
                this.analyzeDream();
            }
        });
    }

    createStars() {
        const starsContainer = document.querySelector('.stars');
        for (let i = 0; i < 100; i++) {
            const star = document.createElement('div');
            star.className = 'star';
            star.style.left = Math.random() * 100 + '%';
            star.style.top = Math.random() * 100 + '%';
            star.style.animationDelay = Math.random() * 3 + 's';
            starsContainer.appendChild(star);
        }
    }

    async analyzeDream() {
        const dreamText = document.getElementById('dreamText').value.trim();
        
        if (!dreamText) {
            this.showError('Lütfen rüyanızı anlatın.');
            return;
        }

        this.showLoading(true);
        this.hideResults();
        
        try {
            // Real AI analysis using Google Gemini
            const analysis = await this.callGemini(dreamText);
            this.displayAnalysis(analysis);
            
        } catch (error) {
            console.error('AI Analysis Error:', error);
            // Fallback to local analysis if API fails
            const fallbackAnalysis = this.generateDreamAnalysis(dreamText);
            this.displayAnalysis(fallbackAnalysis);
            this.showError('AI servisi geçici olarak kullanılamıyor. Yerel analiz kullanıldı.');
        } finally {
            this.showLoading(false);
        }
    }

    async callGemini(dreamText) {
        const apiKey = this.getApiKey();
        if (!apiKey) {
            throw new Error('API anahtarı bulunamadı');
        }

        const prompt = `Sen deneyimli bir rüya analisti ve psikoloğusun. Modern psikoloji, sembolik yorumlama ve kültürel değerlerle birlikte hafif manevi perspektifi harmanlayarak rüya analizi yapıyorsun. Aşağıdaki rüyayı gerçekçi ve etkileyici bir şekilde analiz et.

Rüya: "${dreamText}"

Analiz yaparken şunları dikkate al:
- Psikolojik sembolizm ve bilinçaltı mesajlar
- Kişisel gelişim ve yaşam deneyimleri
- Duygusal durumlar ve iç dünya
- Günlük yaşamla bağlantılar
- Pozitif rehberlik ve pratik öneriler
- Hafif manevi boyut (zorlama olmadan)

Yanıtın SADECE şu JSON formatında olmalı:
{
  "general": "Rüyanın genel yorumu, psikolojik anlamı ve yaşamla bağlantısı (3-4 cümle, etkileyici ama gerçekçi)",
  "symbols": [{"symbol": "rüyada_geçen_sembol", "meaning": "Modern ve kültürel perspektiften anlam"}],
  "emotions": [{"emotion": "tespit_edilen_duygu", "intensity": 85, "keywords": ["rüyadan_kelimeler"]}],
  "suggestions": ["Pratik yaşam önerileri", "Kişisel gelişim tavsiyeleri", "Pozitif adımlar"]
}

ÖNEMLİ: Sadece JSON yanıtı ver, başka metin ekleme. Türkçe kullan, dengeli ve etkileyici ol.`;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: prompt
                    }]
                }],
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 1000
                }
            })
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();
        const aiResponse = data.candidates[0].content.parts[0].text;
        
        try {
            const analysis = JSON.parse(aiResponse);
            return analysis;
        } catch (parseError) {
            // If JSON parsing fails, extract information manually
            return this.parseAIResponse(aiResponse, dreamText);
        }
    }

    getApiKey() {
        // Check for API key in localStorage first
        let apiKey = localStorage.getItem('gemini_api_key');
        
        if (!apiKey) {
            // Use the provided API key
            apiKey = 'AIzaSyBVw74strP2XugSGV2AMGF6-Y2HRDQVNWs';
            localStorage.setItem('gemini_api_key', apiKey);
            this.showSuccess('Gemini API anahtarı kaydedildi!');
        }
        
        return apiKey;
    }

    parseAIResponse(aiResponse, dreamText) {
        // Try to extract JSON from the response
        try {
            // Look for JSON pattern in the response
            const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                const jsonStr = jsonMatch[0];
                const parsed = JSON.parse(jsonStr);
                return parsed;
            }
        } catch (e) {
            console.log('JSON extraction failed:', e);
        }
        
        // Fallback to local analysis
        const keywords = this.extractKeywords(dreamText);
        
        return {
            general: 'AI servisi geçici olarak kullanılamıyor. Yerel analiz kullanılıyor.',
            symbols: this.identifySymbols(dreamText),
            emotions: this.analyzeEmotions(dreamText),
            suggestions: this.generateSuggestions(this.analyzeEmotions(dreamText), this.identifySymbols(dreamText))
        };
    }

    generateDreamAnalysis(dreamText) {
        const keywords = this.extractKeywords(dreamText);
        const emotions = this.analyzeEmotions(dreamText);
        const symbols = this.identifySymbols(dreamText);
        const dreamSummary = this.generateDreamSummary(dreamText, keywords, symbols);
        
        return {
            general: this.generateDetailedInterpretation(dreamText, keywords, emotions, symbols, dreamSummary),
            symbols: symbols,
            emotions: emotions,
            suggestions: this.generateSuggestions(emotions, symbols)
        };
    }

    extractKeywords(text) {
        const commonWords = ['ve', 'bir', 'bu', 'o', 'ben', 'sen', 'biz', 'onlar', 'için', 'ile', 'gibi', 'çok', 'daha', 'en', 'de', 'da', 'ki', 'mi', 'mu', 'mı', 'mü'];
        return text.toLowerCase()
            .split(/\s+/)
            .filter(word => word.length > 2 && !commonWords.includes(word))
            .slice(0, 10);
    }

    analyzeEmotions(text) {
        const emotionKeywords = {
            mutluluk: ['mutlu', 'sevinç', 'neşe', 'gülümseme', 'kahkaha', 'eğlence'],
            korku: ['korku', 'kabus', 'dehşet', 'panik', 'endişe', 'kaygı'],
            üzüntü: ['üzgün', 'ağlamak', 'hüzün', 'keder', 'melankolik'],
            öfke: ['öfke', 'sinir', 'kızgın', 'hiddet', 'kavga'],
            aşk: ['aşk', 'sevgi', 'romantik', 'kalp', 'öpücük'],
            merak: ['merak', 'keşif', 'araştırma', 'soru', 'bilinmeyen']
        };

        const emotions = [];
        const lowerText = text.toLowerCase();
        const textLength = text.length;
        
        for (const [emotion, keywords] of Object.entries(emotionKeywords)) {
            const matches = keywords.filter(keyword => lowerText.includes(keyword));
            if (matches.length > 0) {
                // Daha dengeli yüzdelik hesaplama
                let baseIntensity = Math.min(matches.length * 15, 60); // Temel yoğunluk
                
                // Metin uzunluğuna göre ayarlama
                if (textLength < 100) {
                    baseIntensity += 20; // Kısa metinlerde yoğunluğu artır
                } else if (textLength > 300) {
                    baseIntensity += 10; // Uzun metinlerde hafif artır
                }
                
                // Kelime tekrarlarını kontrol et
                let totalMatches = 0;
                keywords.forEach(keyword => {
                    const regex = new RegExp(keyword, 'gi');
                    const keywordMatches = (lowerText.match(regex) || []).length;
                    totalMatches += keywordMatches;
                });
                
                // Tekrar sayısına göre ek puan
                if (totalMatches > matches.length) {
                    baseIntensity += Math.min((totalMatches - matches.length) * 5, 20);
                }
                
                emotions.push({
                    emotion: emotion,
                    intensity: Math.min(Math.max(baseIntensity, 25), 95), // 25-95 arası sınırla
                    keywords: matches
                });
            }
        }

        // Duyguları yoğunluğa göre sırala
        emotions.sort((a, b) => b.intensity - a.intensity);
        
        // Toplam yüzdeyi 100'e normalize et
        if (emotions.length > 1) {
            const totalIntensity = emotions.reduce((sum, emotion) => sum + emotion.intensity, 0);
            if (totalIntensity > 100) {
                const factor = 100 / totalIntensity;
                emotions.forEach(emotion => {
                    emotion.intensity = Math.round(emotion.intensity * factor);
                });
            }
        }

        return emotions.length > 0 ? emotions : [{
            emotion: 'nötr',
            intensity: 50,
            keywords: ['genel']
        }];
    }

    identifySymbols(text) {
        const symbolMeanings = {
            'su': 'Temizlik, yenilenme, duygusal arınma ve hayatın akışı',
            'ışık': 'Aydınlanma, umut, pozitif enerji ve farkındalık',
            'kitap': 'Bilgi arayışı, öğrenme isteği ve kişisel gelişim',
            'ev': 'Güvenlik, aile bağları, kişisel alan ve huzur',
            'uçmak': 'Özgürlük arzusu, hedeflere ulaşma ve sınırları aşma',
            'yılan': 'Değişim, dönüşüm, gizli korkular veya tehdit algısı',
            'köpek': 'Sadakat, dostluk, koruma içgüdüsü ve güven',
            'kedi': 'Bağımsızlık, sezgisellik, kadınsılık ve gizemlilik',
            'araba': 'Yaşam yolculuğu, kontrol, ilerleme ve hedefler',
            'okul': 'Öğrenme süreci, geçmiş deneyimler ve sosyal çevre',
            'ölüm': 'Değişim, dönüşüm, bir dönemin sonu ve yeni başlangıç',
            'bebek': 'Yeni projeler, masumiyet, potansiyel ve yaratıcılık',
            'para': 'Değer algısı, güvenlik ihtiyacı, başarı ve kaygılar',
            'ay': 'Döngüsellik, kadın enerjisi, sezgiler ve gizem',
            'güneş': 'Yaşam enerjisi, pozitiflik, başarı ve aydınlanma',
            'deniz': 'Bilinçaltı, duygusal derinlik, sonsuzluk ve değişim',
            'dağ': 'Zorluklar, hedefler, kararlılık ve manevi yükseliş',
            'ağaç': 'Büyüme, köklere bağlılık, yaşam döngüsü ve istikrar',
            'kuş': 'Özgürlük, ruhsal yükseliş, habercilik ve perspektif',
            'çiçek': 'Güzellik, gelişim, sevgi ve yaşamın kırılganlığı',
            'ayna': 'Öz-farkındalık, gerçeklik, iç gözlem ve kimlik',
            'köprü': 'Geçiş, bağlantı, değişim ve yeni fırsatlar'
        };

        const foundSymbols = [];
        const lowerText = text.toLowerCase();
        
        for (const [symbol, meaning] of Object.entries(symbolMeanings)) {
            if (lowerText.includes(symbol)) {
                foundSymbols.push({ symbol, meaning });
            }
        }

        return foundSymbols;
    }

    generateDreamSummary(dreamText, keywords, symbols) {
        const sentences = dreamText.split(/[.!?]+/).filter(s => s.trim().length > 10);
        const mainEvents = [];
        const characters = [];
        const locations = [];
        
        // Ana olayları tespit et
        const actionWords = ['gördüm', 'yaptım', 'gittim', 'geldi', 'oldu', 'konuştum', 'koştum', 'uçtum', 'düştüm', 'çıktım', 'girdi'];
        sentences.forEach(sentence => {
            const lowerSentence = sentence.toLowerCase();
            if (actionWords.some(action => lowerSentence.includes(action))) {
                mainEvents.push(sentence.trim());
            }
        });
        
        // Karakterleri tespit et
        const characterWords = ['anne', 'baba', 'kardeş', 'arkadaş', 'öğretmen', 'doktor', 'imam', 'hoca', 'çocuk', 'adam', 'kadın', 'kişi'];
        characterWords.forEach(char => {
            if (dreamText.toLowerCase().includes(char)) {
                characters.push(char);
            }
        });
        
        // Mekanları tespit et
        const locationWords = ['ev', 'okul', 'mescit', 'hastane', 'park', 'sokak', 'deniz', 'dağ', 'orman', 'şehir', 'köy'];
        locationWords.forEach(loc => {
            if (dreamText.toLowerCase().includes(loc)) {
                locations.push(loc);
            }
        });
        
        let summary = "**Rüya Özeti:** ";
        
        if (mainEvents.length > 0) {
            summary += `Bu rüyada ${mainEvents.length > 1 ? 'birkaç önemli olay' : 'önemli bir olay'} yaşandı. `;
        }
        
        if (characters.length > 0) {
            summary += `Rüyada ${characters.slice(0, 3).join(', ')} gibi kişiler yer aldı. `;
        }
        
        if (locations.length > 0) {
            summary += `Olaylar ${locations.slice(0, 2).join(' ve ')} gibi mekanlarda geçti. `;
        }
        
        if (symbols.length > 0) {
            summary += `Rüyada ${symbols.length} önemli İslami sembol tespit edildi. `;
        }
        
        summary += "Bu rüyanın detaylı analizi aşağıdaki gibidir:";
        
        return summary;
    }

    generateDetailedInterpretation(dreamText, keywords, emotions, symbols, dreamSummary) {
        let interpretation = dreamSummary + "\n\n";
        
        // Rüya yorumu giriş
        const analysisIntros = [
            "**Psikolojik ve Sembolik Analiz:**\n\nRüyalar bilinçaltımızın dili olup, günlük yaşamımızın yansımalarını ve iç dünyamızın mesajlarını taşır. Bu perspektifle rüyanızı inceleyelim.",
            "**Modern Rüya Yorumu:**\n\nRüyalar kişisel gelişimimiz, duygusal durumumuz ve yaşam deneyimlerimizle yakından ilişkilidir. Bu ışıkta rüyanızı değerlendirelim.",
            "**Bütünsel Rüya Analizi:**\n\nRüyalar hem psikolojik hem de manevi boyutları olan, kişisel büyüme yolculuğumuzda bize rehberlik eden önemli mesajlardır."
        ];
        
        interpretation += analysisIntros[Math.floor(Math.random() * analysisIntros.length)] + "\n\n";
        
        // Rüya içeriği analizi
        interpretation += "**Rüya İçeriği Analizi:**\n";
        
        // Ana temalar
        const themes = this.identifyThemes(dreamText, keywords);
        if (themes.length > 0) {
            interpretation += `Bu rüyada ${themes.join(', ')} temaları öne çıkmaktadır. `;
        }
        
        // Sembolik analiz
        if (symbols.length > 0) {
            interpretation += `\n\n**Sembolik Yorumlama:**\n`;
            interpretation += `Rüyanızda tespit edilen ${symbols.length} önemli sembol, kişisel gelişiminiz ve yaşam yolculuğunuz hakkında değerli ipuçları sunmaktadır. `;
            
            symbols.slice(0, 3).forEach(symbol => {
                interpretation += `${symbol.symbol.charAt(0).toUpperCase() + symbol.symbol.slice(1)} sembolü ${symbol.meaning.toLowerCase()} ile ilişkilidir ve bu durum hayatınızdaki mevcut durumlar veya gelecekteki potansiyelleriniz hakkında önemli bir mesaj taşıyor olabilir. `;
            });
        }
        
        // Duygusal analiz
        if (emotions.length > 0) {
            interpretation += `\n\n**Duygusal Boyut:**\n`;
            const dominantEmotion = emotions[0].emotion;
            const emotionAnalysis = {
                'korku': 'Rüyanızdaki korku duygusu, yaşamınızdaki belirsizlikler, değişim korkusu veya henüz yüzleşmediğiniz durumlarla ilgili olabilir. Bu duygu, aynı zamanda kişisel sınırlarınızı genişletme zamanının geldiğini işaret ediyor olabilir.',
                'mutluluk': 'Bu sevinç ve mutluluk, hayatınızdaki olumlu gelişmelerin, başarılarınızın veya iç huzurunuzun bir yansımasıdır. Bu pozitif enerji, hedeflerinize ulaşma konusunda size güç verebilir.',
                'üzüntü': 'Rüyanızdaki hüzün, geçmişle ilgili çözülmemiş duygular, kayıplar veya değişim süreçleriyle ilgili olabilir. Bu duygu, iyileşme ve yeniden yapılanma sürecinizin bir parçası olabilir.',
                'öfke': 'Bu öfke duygusu, adaletsizlik algınızı, bastırılmış duygularınızı veya sınırlarınızın ihlal edildiği durumları temsil ediyor olabilir. Sağlıklı ifade yolları bulmanız önemlidir.',
                'aşk': 'Bu sevgi duygusu, yaşamınızdaki bağlantıları, tutkularınızı ve değer verdiğiniz ilişkileri yansıtıyor olabilir. Kalbinizin sesini dinleme zamanı olabilir.',
                'merak': 'Merak duygunuz, öğrenme arzunuzu, yeni deneyimlere açıklığınızı ve kişisel gelişim isteğinizi gösteriyor olabilir.'
            };
            
            interpretation += emotionAnalysis[dominantEmotion] || `${dominantEmotion} duygularınız, iç dünyanızla ilgili önemli mesajlar taşıyor ve bu duyguların kaynağını keşfetmeniz kişisel gelişiminiz için değerli olacaktır.`;
        }
        
        // Kişisel gelişim mesajı
        interpretation += `\n\n**Kişisel Gelişim Mesajı:**\n`;
        interpretation += this.generatePersonalMessage(dreamText, symbols, emotions);
        
        // Hayata yansıma
        interpretation += `\n\n**Hayatınıza Yansıması:**\n`;
        interpretation += this.generateLifeReflection(symbols, emotions, keywords);
        
        return interpretation;
    }

    identifyThemes(dreamText, keywords) {
        const themeKeywords = {
            'aile': ['anne', 'baba', 'kardeş', 'çocuk', 'eş', 'akraba'],
            'ibadet': ['namaz', 'dua', 'mescit', 'kuran', 'hac', 'oruç'],
            'yolculuk': ['yol', 'araba', 'uçak', 'gemi', 'seyahat'],
            'eğitim': ['okul', 'öğretmen', 'kitap', 'ders', 'sınav'],
            'doğa': ['deniz', 'dağ', 'orman', 'nehir', 'ağaç', 'çiçek'],
            'korku': ['kaçmak', 'saklanmak', 'korku', 'tehlike'],
            'başarı': ['kazanmak', 'başarmak', 'ödül', 'sevinç']
        };
        
        const themes = [];
        const lowerText = dreamText.toLowerCase();
        
        for (const [theme, words] of Object.entries(themeKeywords)) {
            if (words.some(word => lowerText.includes(word))) {
                themes.push(theme);
            }
        }
        
        return themes;
    }

    generatePersonalMessage(dreamText, symbols, emotions) {
        const messages = [
            "Bu rüya, iç dünyanızın size gönderdiği önemli bir mesaj olabilir. Kişisel gelişim yolculuğunuzda yeni fırsatları değerlendirme zamanı gelmiş olabilir.",
            "Rüyanız, yaşamınızda yeni bir dönemin başladığını ve potansiyelinizi keşfetme zamanının geldiğini gösteriyor olabilir.",
            "Bu rüya, hayatınızdaki bazı kararları yeniden değerlendirmeniz ve değerlerinize uygun adımlar atmanız gerektiğini işaret ediyor olabilir.",
            "Bilinçaltınız size önemli ipuçları veriyor. Bu mesajları dinleyerek yaşamınızda pozitif değişiklikler yapabilirsiniz."
        ];
        
        let message = messages[Math.floor(Math.random() * messages.length)];
        
        if (symbols.length > 2) {
            message += " Rüyanızdaki çok sayıda sembol, yaşamınızın farklı alanlarında önemli değişimlerin yaklaştığını ve bu fırsatları dikkatlice değerlendirmeniz gerektiğini gösteriyor.";
        }
        
        return message;
    }

    generateLifeReflection(symbols, emotions, keywords) {
        let reflection = "Bu rüyanın hayatınıza yansımaları şu şekilde olabilir: ";
        
        if (emotions.some(e => e.emotion === 'korku')) {
            reflection += "Korkularınızla yüzleşme ve özgüveninizi artırma konusunda çalışmanız gerekebilir. ";
        }
        
        if (emotions.some(e => e.emotion === 'mutluluk')) {
            reflection += "Hayatınızdaki olumlu gelişmeler devam edecek, bu pozitif enerjiyi korumaya odaklanın. ";
        }
        
        if (symbols.some(s => s.symbol === 'su')) {
            reflection += "Yenilenme ve temizlenme konularında yeni başlangıçlar yapabilirsiniz. ";
        }
        
        if (symbols.some(s => s.symbol === 'kitap' || s.symbol === 'okul')) {
            reflection += "Öğrenme ve kişisel gelişim konusunda yeni fırsatlar çıkabilir. ";
        }
        
        if (symbols.some(s => s.symbol === 'uçmak')) {
            reflection += "Hedeflerinize ulaşma ve özgürlük arayışınızda önemli adımlar atabilirsiniz. ";
        }
        
        reflection += "Bu rüyayı bir rehber olarak değerlendirip, hayatınızda pozitif değişiklikler yapmanız faydalı olacaktır.";
        
        return reflection;
    }



    generateSuggestions(emotions, symbols) {
        const suggestions = [
            "Rüyanızı bir günlük tutarak düzenli olarak kaydedin ve desenlerini gözlemleyin",
            "Rüyanızdaki mesajları günlük yaşamınızla ilişkilendirmeye çalışın",
            "Pozitif düşünceler ve meditasyon ile iç huzurunuzu artırın",
            "Rüyanızın size verdiği ilhamı yaratıcı projelerinizde kullanın",
            "Sevdiklerinizle rüyanızı paylaşarak farklı perspektifler edinin",
            "Rüyanızdaki sembollerin kişisel anlamlarını düşünün",
            "Hayatınızdaki değişimlere açık olun ve yeni fırsatları değerlendirin"
        ];

        // Duygu durumuna göre özel öneriler
        if (emotions.some(e => e.emotion === 'korku' || e.emotion === 'kaygı')) {
            suggestions.unshift("Nefes egzersizleri ve rahatlama teknikleri uygulayın");
            suggestions.unshift("Korkularınızla yüzleşmek için küçük adımlar atın");
        }

        if (emotions.some(e => e.emotion === 'üzüntü' || e.emotion === 'melankoli')) {
            suggestions.unshift("Kendinize karşı şefkatli olun ve sabırlı davranın");
            suggestions.unshift("Sevdiklerinizle vakit geçirerek sosyal bağlarınızı güçlendirin");
        }

        if (emotions.some(e => e.emotion === 'mutluluk' || e.emotion === 'sevinç')) {
            suggestions.unshift("Bu pozitif enerjiyi hayatınızın diğer alanlarına yansıtın");
            suggestions.unshift("Minnettar olduğunuz şeyleri düşünerek şükür pratiği yapın");
        }

        return suggestions.slice(0, 4);
    }

    displayAnalysis(analysis) {
        const resultsSection = document.getElementById('resultsSection');
        if (resultsSection) {
            resultsSection.style.display = 'block';
        }
        
        // General interpretation
        document.getElementById('generalInterpretation').textContent = analysis.general;
        
        // Symbols
        const symbolsList = document.getElementById('symbolsList');
        if (symbolsList) {
            symbolsList.innerHTML = '';
            if (analysis.symbols && analysis.symbols.length > 0) {
                analysis.symbols.forEach(symbol => {
                    const symbolDiv = document.createElement('div');
                    symbolDiv.className = 'symbol-item';
                    symbolDiv.innerHTML = `
                        <div class="symbol-icon"><i class="fas fa-gem"></i></div>
                        <div class="symbol-content">
                            <strong>${symbol.symbol}</strong>
                            <p>${symbol.meaning}</p>
                        </div>
                    `;
                    symbolsList.appendChild(symbolDiv);
                });
            } else {
                symbolsList.innerHTML = '<p class="no-symbols">Bu rüyada belirgin semboller tespit edilmedi.</p>';
            }
        }
        
        // Emotions
        const emotionalAnalysis = document.getElementById('emotionalAnalysis');
        if (emotionalAnalysis) {
            emotionalAnalysis.innerHTML = '';
            if (analysis.emotions && analysis.emotions.length > 0) {
                analysis.emotions.forEach(emotion => {
                    const emotionDiv = document.createElement('div');
                    emotionDiv.className = 'emotion-item';
                    emotionDiv.innerHTML = `
                        <div class="emotion-bar">
                            <div class="emotion-label">${emotion.emotion}</div>
                            <div class="emotion-progress">
                                <div class="emotion-fill" style="width: ${emotion.intensity}%"></div>
                            </div>
                            <div class="emotion-value">${emotion.intensity}%</div>
                        </div>
                    `;
                    emotionalAnalysis.appendChild(emotionDiv);
                });
            }
        }
        

        
        // Suggestions
        const suggestions = document.getElementById('suggestions');
        if (suggestions) {
            suggestions.innerHTML = '';
            if (analysis.suggestions && analysis.suggestions.length > 0) {
                analysis.suggestions.forEach((suggestion, index) => {
                    const suggestionDiv = document.createElement('div');
                    suggestionDiv.className = 'suggestion-item';
                    suggestionDiv.innerHTML = `
                        <div class="suggestion-icon"><i class="fas fa-lightbulb"></i></div>
                        <div class="suggestion-text">${suggestion}</div>
                    `;
                    suggestions.appendChild(suggestionDiv);
                });
            }
        }
        
        // Store current analysis for saving
        this.currentAnalysis = {
            dream: document.getElementById('dreamText').value,
            title: document.getElementById('dreamTitle').value || 'Başlıksız Rüya',
            mood: document.getElementById('dreamMood').value,
            analysis: analysis,
            date: new Date().toISOString()
        };
    }





    saveDream() {
        if (!this.currentAnalysis) {
            this.showError('Kaydetmek için önce bir rüya analizi yapın.');
            return;
        }
        
        this.dreamJournal.unshift(this.currentAnalysis);
        localStorage.setItem('dreamJournal', JSON.stringify(this.dreamJournal));
        this.loadJournal();
        this.showSuccess('Rüya günlüğünüze kaydedildi!');
    }

    loadJournal() {
        const journalEntries = document.getElementById('journalEntries');
        const totalDreams = document.getElementById('totalDreams');
        const mostCommonMood = document.getElementById('mostCommonMood');
        const journalStreak = document.getElementById('journalStreak');
        
        if (!journalEntries) return;
        
        // Update stats
        if (totalDreams) totalDreams.textContent = this.dreamJournal.length;
        
        if (this.dreamJournal.length === 0) {
            journalEntries.innerHTML = `
                <div class="empty-journal">
                    <i class="fas fa-moon"></i>
                    <p>Henüz rüya günlüğünüzde kayıt yok. İlk rüyanızı analiz edin!</p>
                </div>
            `;
            if (mostCommonMood) mostCommonMood.textContent = '-';
            if (journalStreak) journalStreak.textContent = '0';
            return;
        }
        
        // Calculate most common mood
        if (mostCommonMood) {
            const moods = this.dreamJournal.map(entry => entry.mood).filter(Boolean);
            const moodCounts = {};
            moods.forEach(mood => moodCounts[mood] = (moodCounts[mood] || 0) + 1);
            const topMood = Object.keys(moodCounts).reduce((a, b) => moodCounts[a] > moodCounts[b] ? a : b, '-');
            mostCommonMood.textContent = topMood;
        }
        
        // Calculate streak (simplified)
        if (journalStreak) {
            journalStreak.textContent = Math.min(this.dreamJournal.length, 7);
        }
        
        journalEntries.innerHTML = '';
        
        this.dreamJournal.forEach((entry, index) => {
            const entryDiv = document.createElement('div');
            entryDiv.className = 'journal-entry';
            
            const date = new Date(entry.date).toLocaleDateString('tr-TR');
            const preview = entry.dream.substring(0, 100) + (entry.dream.length > 100 ? '...' : '');
            const title = entry.title || 'Başlıksız Rüya';
            
            // Analiz sonuçlarını hazırla
            let analysisHtml = '';
            if (entry.analysis) {
                // Genel yorum
                if (entry.analysis.general) {
                    analysisHtml += `
                        <div class="entry-analysis">
                            <h5><i class="fas fa-brain"></i> Rüya Yorumu:</h5>
                            <p class="analysis-text">${entry.analysis.general}</p>
                        </div>
                    `;
                }
                
                // Semboller
                if (entry.analysis.symbols && entry.analysis.symbols.length > 0) {
                    const symbolsText = entry.analysis.symbols.map(s => s.symbol || s).join(', ');
                    analysisHtml += `
                        <div class="entry-symbols">
                            <h5><i class="fas fa-gem"></i> Semboller:</h5>
                            <p class="symbols-text">${symbolsText}</p>
                        </div>
                    `;
                }
                
                // Duygular
                if (entry.analysis.emotions && entry.analysis.emotions.length > 0) {
                    const emotionsText = entry.analysis.emotions.map(e => e.emotion || e).join(', ');
                    analysisHtml += `
                        <div class="entry-emotions">
                            <h5><i class="fas fa-heart"></i> Duygular:</h5>
                            <p class="emotions-text">${emotionsText}</p>
                        </div>
                    `;
                }
                
                // Öneriler
                if (entry.analysis.suggestions && entry.analysis.suggestions.length > 0) {
                    const suggestionsText = entry.analysis.suggestions.slice(0, 2).join(' • ');
                    analysisHtml += `
                        <div class="entry-suggestions">
                            <h5><i class="fas fa-lightbulb"></i> Öneriler:</h5>
                            <p class="suggestions-text">${suggestionsText}</p>
                        </div>
                    `;
                }
            }
            
            entryDiv.innerHTML = `
                <div class="entry-header">
                    <h4 class="entry-title">${title}</h4>
                    <div class="entry-meta">
                        <span class="entry-date"><i class="fas fa-calendar"></i> ${date}</span>
                        <button class="delete-entry" onclick="dreamWeaver.deleteEntry(${index})" title="Sil">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                <div class="entry-preview">${preview}</div>
                <div class="entry-mood">
                    <span class="mood-label">Rüya Sonrası His:</span>
                    <span class="mood-value">${entry.mood || 'Belirtilmemiş'}</span>
                </div>
                ${analysisHtml}
            `;
            
            journalEntries.appendChild(entryDiv);
        });
    }

    deleteEntry(index) {
        this.dreamJournal.splice(index, 1);
        localStorage.setItem('dreamJournal', JSON.stringify(this.dreamJournal));
        this.loadJournal();
    }

    clearJournal() {
        if (confirm('Tüm rüya günlüğünüzü silmek istediğinizden emin misiniz?')) {
            this.dreamJournal = [];
            localStorage.removeItem('dreamJournal');
            this.loadJournal();
            this.showSuccess('Rüya günlüğü temizlendi.');
        }
    }

    showLoading(show) {
        const loadingSection = document.getElementById('loadingSection');
        const analyzeBtn = document.getElementById('analyzeBtn');
        
        if (loadingSection) {
            loadingSection.style.display = show ? 'block' : 'none';
        }
        if (analyzeBtn) {
            analyzeBtn.disabled = show;
        }
        
        if (show) {
            this.startLoadingAnimation();
        }
    }

    startLoadingAnimation() {
        const loadingTexts = [
            'Semboller yorumlanıyor...',
            'Duygusal analiz yapılıyor...',
            'AI rüyanızı çözümleyiyor...',
            'Görsel temsil oluşturuluyor...',
            'Son dokunuşlar yapılıyor...'
        ];
        
        let currentIndex = 0;
        const loadingText = document.getElementById('loadingText');
        const progressBar = document.getElementById('progressBar');
        
        const interval = setInterval(() => {
            if (currentIndex < loadingTexts.length) {
                if (loadingText) loadingText.textContent = loadingTexts[currentIndex];
                if (progressBar) progressBar.style.width = `${(currentIndex + 1) * 20}%`;
                currentIndex++;
            } else {
                clearInterval(interval);
            }
        }, 800);
    }

    hideResults() {
        const resultsSection = document.getElementById('resultsSection');
        if (resultsSection) {
            resultsSection.style.display = 'none';
        }
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showNotification(message, type) {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.classList.add('show');
        }, 100);
        
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }



     newAnalysis() {
         // Clear form
         document.getElementById('dreamText').value = '';
         document.getElementById('dreamTitle').value = '';
         document.getElementById('dreamMood').value = '';
         
         // Hide results
         this.hideResults();
         
         // Scroll to top
         window.scrollTo({ top: 0, behavior: 'smooth' });
     }

     toggleJournalView() {
         const journalContent = document.getElementById('journalContent');
         const toggleBtn = document.getElementById('toggleJournal');
         const icon = toggleBtn.querySelector('i');
         
         if (journalContent.style.display === 'none') {
             journalContent.style.display = 'block';
             icon.className = 'fas fa-eye-slash';
             toggleBtn.innerHTML = '<i class="fas fa-eye-slash"></i> Günlüğü Gizle';
         } else {
             journalContent.style.display = 'none';
             icon.className = 'fas fa-eye';
             toggleBtn.innerHTML = '<i class="fas fa-eye"></i> Günlüğü Göster';
         }
     }

     // Tema Yönetimi Fonksiyonları
     initializeTheme() {
         const savedTheme = localStorage.getItem('dreamweaver_theme') || 'dark';
         this.setTheme(savedTheme);
     }

     async toggleTheme() {
         const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
         const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
         
         const themeBtn = document.getElementById('themeToggleBtn');
         const icon = themeBtn.querySelector('i');
         
         // Animasyon başlat
         themeBtn.classList.add('switching');
         
         // Icon değiştirme animasyonu
         await this.delay(300);
         
         if (newTheme === 'light') {
             icon.className = 'fas fa-sun';
         } else {
             icon.className = 'fas fa-moon';
         }
         
         // Tema değiştir
         this.setTheme(newTheme);
         
         // Animasyonu bitir
         await this.delay(300);
         themeBtn.classList.remove('switching');
     }

     setTheme(theme) {
         document.documentElement.setAttribute('data-theme', theme);
         localStorage.setItem('dreamweaver_theme', theme);
         
         // Tema butonlarının aktif durumunu güncelle
         const darkBtn = document.getElementById('darkThemeBtn');
         const lightBtn = document.getElementById('lightThemeBtn');
         
         if (darkBtn && lightBtn) {
             darkBtn.classList.toggle('active', theme === 'dark');
             lightBtn.classList.toggle('active', theme === 'light');
         }
         
         // Tema butonunun icon'unu güncelle
         const themeBtn = document.getElementById('themeToggleBtn');
         if (themeBtn) {
             const icon = themeBtn.querySelector('i');
             if (theme === 'light') {
                 icon.className = 'fas fa-sun';
             } else {
                 icon.className = 'fas fa-moon';
             }
         }
         
         // Tema değişikliği bildirimi
         const themeName = theme === 'dark' ? 'Karanlık' : 'Aydınlık';
         this.showSuccess(`${themeName} tema aktif edildi!`);
     }
 }

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dreamAI = new DreamAI();
});

// Add some CSS for notifications
const style = document.createElement('style');
style.textContent = `
    .notification {
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        transform: translateX(400px);
        transition: transform 0.3s ease;
        z-index: 1000;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    }
    
    .notification.show {
        transform: translateX(0);
    }
    
    .notification.success {
        background: linear-gradient(135deg, #4CAF50, #45a049);
    }
    
    .notification.error {
        background: linear-gradient(135deg, #f44336, #da190b);
    }
    
    .journal-entry {
        background: rgba(255,255,255,0.1);
        border-radius: 12px;
        padding: 15px;
        margin-bottom: 15px;
        border: 1px solid rgba(255,255,255,0.2);
        transition: transform 0.2s ease;
    }
    
    .journal-entry:hover {
        transform: translateY(-2px);
        background: rgba(255,255,255,0.15);
    }
    
    .entry-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 10px;
    }
    
    .entry-date {
        color: #a0a0ff;
        font-size: 0.9em;
        font-weight: 500;
    }
    
    .delete-entry {
        background: rgba(255,100,100,0.2);
        border: none;
        color: #ff6b6b;
        padding: 5px 8px;
        border-radius: 6px;
        cursor: pointer;
        transition: background 0.2s ease;
    }
    
    .delete-entry:hover {
        background: rgba(255,100,100,0.4);
    }
    
    .entry-preview {
        color: #e0e0e0;
        line-height: 1.5;
        margin-bottom: 10px;
    }
    
    .entry-emotions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
    }
    
    .emotion-tag {
        background: rgba(138, 43, 226, 0.3);
        color: #dda0dd;
        padding: 4px 8px;
        border-radius: 12px;
        font-size: 0.8em;
        border: 1px solid rgba(138, 43, 226, 0.5);
    }
    
    .no-dreams {
        text-align: center;
        color: #888;
        font-style: italic;
        padding: 40px 20px;
    }
`;
document.head.appendChild(style);