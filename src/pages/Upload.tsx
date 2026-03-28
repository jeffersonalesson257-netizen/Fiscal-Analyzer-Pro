import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { UploadCloud, File, CheckCircle, AlertCircle, Loader2, X } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { useNavigate } from 'react-router-dom';
import { cn, formatCurrency } from '@/lib/utils';
import { GoogleGenAI, Type } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export function UploadPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [errors, setErrors] = useState<{fileName: string, error: string}[]>([]);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  
  const addInvoice = useAppStore(state => state.addInvoice);
  const fetchStats = useAppStore(state => state.fetchStats);
  const navigate = useNavigate();

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFiles(prev => [...prev, ...acceptedFiles]);
      setResults([]);
      setErrors([]);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'text/xml': ['.xml']
    }
  } as any);

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const getBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(',')[1]);
      };
      reader.onerror = error => reject(error);
    });
  };

  const processFile = async (file: File) => {
    try {
      const base64Data = await getBase64(file);
      let mimeType = file.type;
      if (mimeType === "application/xml" || file.name.endsWith('.xml')) {
        mimeType = "text/xml";
      }

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  data: base64Data,
                  mimeType: mimeType,
                },
              },
              { text: "Analyze this Brazilian tax invoice (Nota Fiscal). Extract the issuer CNPJ, recipient CNPJ, total value, issue date, operation nature, and identify all taxes (PIS, COFINS, CSLL, ISS, ICMS, IR) with their respective values and rates if available. Also, classify the invoice type (Product or Service) and detect any possible inconsistencies or missing mandatory taxes based on standard Brazilian tax rules. Return the result as a structured JSON." }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              issuerCnpj: { type: Type.STRING, description: "CNPJ do emitente" },
              issuerName: { type: Type.STRING, description: "Nome ou Razão Social do emitente" },
              recipientCnpj: { type: Type.STRING, description: "CNPJ do destinatário" },
              recipientName: { type: Type.STRING, description: "Nome ou Razão Social do destinatário" },
              issueDate: { type: Type.STRING, description: "Data de emissão no formato YYYY-MM-DD" },
              totalValue: { type: Type.NUMBER, description: "Valor total da nota" },
              operationNature: { type: Type.STRING, description: "Natureza da operação" },
              invoiceType: { type: Type.STRING, description: "Tipo da nota: 'Produto', 'Serviço' ou 'Mista'" },
              taxes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING, description: "Nome do imposto (ex: PIS, COFINS, ICMS)" },
                    value: { type: Type.NUMBER, description: "Valor do imposto" },
                    rate: { type: Type.NUMBER, description: "Alíquota do imposto em porcentagem" },
                    isRetained: { type: Type.BOOLEAN, description: "Se o imposto foi retido na fonte" }
                  },
                  required: ["name", "value"]
                }
              },
              inconsistencies: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Lista de possíveis inconsistências fiscais ou avisos"
              },
              riskScore: { type: Type.NUMBER, description: "Score de risco fiscal de 0 a 100 (0 = sem risco, 100 = alto risco)" }
            },
            required: ["issuerCnpj", "totalValue", "invoiceType", "taxes", "riskScore"]
          }
        }
      });

      const data = JSON.parse(response.text || "{}");

      // Save to backend
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file.name, data }),
      });
      
      if (!res.ok) {
        throw new Error('Falha ao salvar a nota fiscal no servidor');
      }
      
      const savedInvoice = await res.json();
      return { success: true, data: savedInvoice };
    } catch (err: any) {
      console.error(`Analysis Error for ${file.name}:`, err);
      let errorMessage = err.message || 'Ocorreu um erro desconhecido durante a análise.';
      if (err.message?.includes("API key not valid")) {
        errorMessage = "A chave da API do Gemini é inválida. Por favor, verifique as configurações (Secrets).";
      }
      return { success: false, error: errorMessage };
    }
  };

  const handleAnalyze = async () => {
    if (files.length === 0) return;
    
    setIsAnalyzing(true);
    setErrors([]);
    setResults([]);
    setProgress({ current: 0, total: files.length });
    
    const newResults = [];
    const newErrors = [];

    for (let i = 0; i < files.length; i++) {
      setProgress({ current: i + 1, total: files.length });
      const result = await processFile(files[i]);
      if (result.success) {
        newResults.push(result.data);
        addInvoice(result.data);
      } else {
        newErrors.push({ fileName: files[i].name, error: result.error });
      }
    }

    setResults(newResults);
    setErrors(newErrors);
    fetchStats();
    setIsAnalyzing(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-8"
    >
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Análise Inteligente</h1>
        <p className="text-zinc-500 mt-1">Faça upload de uma ou mais notas fiscais (PDF, Imagem ou XML) para extração e análise automática em lote.</p>
      </div>

      {results.length === 0 && errors.length === 0 ? (
        <div className="space-y-6">
          <div 
            {...getRootProps()} 
            className={cn(
              "border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-200",
              isDragActive ? "border-indigo-500 bg-indigo-500/5" : "border-zinc-300 dark:border-zinc-700 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-zinc-50 dark:hover:bg-zinc-800/50",
              files.length > 0 ? "border-emerald-500 bg-emerald-500/5" : ""
            )}
          >
            <input {...getInputProps()} />
            
            <div className="flex flex-col items-center justify-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                <UploadCloud className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
              </div>
              
              <div>
                <p className="text-lg font-medium">Arraste e solte suas notas fiscais aqui</p>
                <p className="text-sm text-zinc-500 mt-1">ou clique para selecionar arquivos</p>
              </div>
              
              <div className="flex gap-2 mt-4">
                <span className="px-2 py-1 text-xs font-medium bg-zinc-100 dark:bg-zinc-800 rounded-md">PDF</span>
                <span className="px-2 py-1 text-xs font-medium bg-zinc-100 dark:bg-zinc-800 rounded-md">JPG/PNG</span>
                <span className="px-2 py-1 text-xs font-medium bg-zinc-100 dark:bg-zinc-800 rounded-md">XML</span>
              </div>
            </div>
          </div>

          {files.length > 0 && (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 space-y-3">
              <h3 className="font-medium text-sm text-zinc-500 uppercase tracking-wider">Arquivos Selecionados ({files.length})</h3>
              <div className="max-h-60 overflow-y-auto space-y-2">
                {files.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-100 dark:border-zinc-800">
                    <div className="flex items-center gap-3">
                      <File className="w-5 h-5 text-indigo-500" />
                      <div>
                        <p className="text-sm font-medium truncate max-w-[200px] sm:max-w-md">{file.name}</p>
                        <p className="text-xs text-zinc-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                      </div>
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); removeFile(idx); }}
                      className="p-1.5 text-zinc-400 hover:text-rose-500 transition-colors"
                      disabled={isAnalyzing}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              onClick={handleAnalyze}
              disabled={files.length === 0 || isAnalyzing}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Analisando {progress.current} de {progress.total}...
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5" />
                  Processar {files.length > 1 ? 'Notas Fiscais' : 'Nota Fiscal'}
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-lg overflow-hidden"
        >
          <div className="p-6 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">Processamento Concluído</h3>
                <p className="text-sm text-zinc-500">{results.length} notas analisadas com sucesso, {errors.length} erros.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={() => { setFiles([]); setResults([]); setErrors([]); }}
                className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
              >
                Nova Análise
              </button>
              <button 
                onClick={() => navigate('/invoices')}
                className="px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
              >
                Ver Todas
              </button>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {errors.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-rose-600 dark:text-rose-400 uppercase tracking-wider">Erros no Processamento</h4>
                <div className="space-y-2">
                  {errors.map((err, idx) => (
                    <div key={idx} className="p-4 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-lg flex items-start gap-3 text-rose-600 dark:text-rose-400">
                      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-sm">{err.fileName}</p>
                        <p className="text-sm mt-1">{err.error}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {results.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Processadas com Sucesso</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {results.map((res, idx) => (
                    <div key={idx} className="p-4 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-800/30">
                      <div className="flex items-center gap-2 mb-2">
                        <FileText className="w-4 h-4 text-indigo-500" />
                        <p className="font-medium text-sm truncate">{res.fileName}</p>
                      </div>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-zinc-500">Emitente:</span>
                          <span className="font-medium truncate max-w-[150px]">{res.data.issuerName || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-500">Valor:</span>
                          <span className="font-medium text-emerald-600 dark:text-emerald-400">{formatCurrency(res.data.totalValue || 0)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-500">Risco:</span>
                          <span className={cn(
                            "font-medium",
                            (res.data.riskScore || 0) > 70 ? "text-rose-600 dark:text-rose-400" :
                            (res.data.riskScore || 0) > 30 ? "text-amber-600 dark:text-amber-400" :
                            "text-emerald-600 dark:text-emerald-400"
                          )}>
                            {res.data.riskScore || 0}/100
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
