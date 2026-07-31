CREATE POLICY "arquivos clientes leitura" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'arquivos-clientes' AND ((storage.foldername(name))[1] = public.minha_unidade(auth.uid())::text OR public.has_role(auth.uid(), 'master')));
CREATE POLICY "arquivos clientes envio" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'arquivos-clientes' AND ((storage.foldername(name))[1] = public.minha_unidade(auth.uid())::text OR public.has_role(auth.uid(), 'master')));
CREATE POLICY "arquivos clientes remocao" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'arquivos-clientes' AND ((storage.foldername(name))[1] = public.minha_unidade(auth.uid())::text OR public.has_role(auth.uid(), 'master')));