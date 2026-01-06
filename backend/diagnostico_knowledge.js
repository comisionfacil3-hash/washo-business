// DIAGNÃ"STICO KNOWLEDGE BASE - WASHO BUSINESS
// Ejecutar: node diagnostico_knowledge.js

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

console.log('='.repeat(70));
console.log('🔍 DIAGNÃ"STICO KNOWLEDGE BASE - WASHO BUSINESS');
console.log('='.repeat(70));

async function diagnostico() {
  try {
    
    // ===================================================================
    // 1. VERIFICAR NEGOCIOS REGISTRADOS
    // ===================================================================
    console.log('\n📊 1. NEGOCIOS REGISTRADOS:');
    console.log('-'.repeat(70));
    
    const { data: businesses, error: bizError } = await supabase
      .from('businesses')
      .select('id, business_name, owner_email, plan_type, ai_enabled')
      .order('created_at', { ascending: false });
    
    if (bizError) {
      console.error('❌ Error obteniendo negocios:', bizError);
    } else {
      console.log(`Total de negocios: ${businesses.length}\n`);
      businesses.forEach((biz, index) => {
        console.log(`${index + 1}. ${biz.business_name}`);
        console.log(`   ID: ${biz.id}`);
        console.log(`   Email: ${biz.owner_email}`);
        console.log(`   Plan: ${biz.plan_type}`);
        console.log(`   IA habilitada: ${biz.ai_enabled ? '✅ SÍ' : '❌ NO'}`);
        console.log('');
      });
    }
    
    // ===================================================================
    // 2. KNOWLEDGE BASE POR NEGOCIO
    // ===================================================================
    console.log('\n📚 2. KNOWLEDGE BASE POR NEGOCIO:');
    console.log('-'.repeat(70));
    
    for (const biz of businesses) {
      const { data: knowledge, error: knError } = await supabase
        .from('knowledge_base')
        .select('*')
        .eq('business_id', biz.id)
        .order('created_at', { ascending: false });
      
      if (knError) {
        console.error(`❌ Error en ${biz.business_name}:`, knError);
        continue;
      }
      
      console.log(`\n🏢 ${biz.business_name}:`);
      console.log(`   Total items: ${knowledge.length}`);
      
      if (knowledge.length === 0) {
        console.log('   ⚠️ NO HAY CONOCIMIENTO AGREGADO');
      } else {
        // Contar por tipo
        const porTipo = knowledge.reduce((acc, item) => {
          acc[item.type] = (acc[item.type] || 0) + 1;
          return acc;
        }, {});
        
        console.log(`   Por tipo:`, porTipo);
        console.log(`   Activos: ${knowledge.filter(k => k.is_active).length}`);
        console.log(`   Inactivos: ${knowledge.filter(k => !k.is_active).length}`);
        
        // Mostrar primeros 3 items
        console.log(`\n   📋 Primeros items:`);
        knowledge.slice(0, 3).forEach((item, idx) => {
          console.log(`\n   ${idx + 1}. Tipo: ${item.type} | Activo: ${item.is_active ? '✅' : '❌'}`);
          
          if (item.type === 'faq') {
            console.log(`      Pregunta: ${item.question?.substring(0, 50)}...`);
            console.log(`      Respuesta: ${item.answer?.substring(0, 50)}...`);
          } else if (item.type === 'product') {
            console.log(`      Producto: ${item.product_name}`);
            console.log(`      Precio: Bs. ${item.product_price}`);
          } else if (item.type === 'policy') {
            console.log(`      Título: ${item.title}`);
            console.log(`      Contenido: ${item.content?.substring(0, 50)}...`);
          } else if (item.type === 'prompt_file') {
            console.log(`      Título: ${item.title}`);
            console.log(`      Contenido: ${item.content?.substring(0, 50)}...`);
          }
          
          console.log(`      Usado: ${item.usage_count || 0} veces`);
        });
      }
    }
    
    // ===================================================================
    // 3. TEST DE BÃšSQUEDA
    // ===================================================================
    console.log('\n\n🔍 3. TEST DE BÃšSQUEDA EN KNOWLEDGE BASE:');
    console.log('-'.repeat(70));
    
    const testQueries = [
      'horario',
      'precio',
      'devoluciones',
      'producto',
      'envío'
    ];
    
    for (const biz of businesses) {
      console.log(`\n🏢 ${biz.business_name}:`);
      
      for (const query of testQueries) {
        const searchTerm = `%${query.toLowerCase()}%`;
        
        const { data: results, error: searchError } = await supabase
          .from('knowledge_base')
          .select('*')
          .eq('business_id', biz.id)
          .eq('is_active', true)
          .or(`title.ilike.${searchTerm},content.ilike.${searchTerm},question.ilike.${searchTerm},answer.ilike.${searchTerm},product_name.ilike.${searchTerm}`)
          .limit(5);
        
        if (searchError) {
          console.log(`   ❌ Error buscando "${query}":`, searchError);
        } else {
          console.log(`   🔎 "${query}": ${results.length} resultados`);
          if (results.length > 0) {
            results.forEach(r => {
              console.log(`      - ${r.type}: ${r.question || r.product_name || r.title || 'Sin título'}`);
            });
          }
        }
      }
    }
    
    // ===================================================================
    // 4. Ãšltimas conversaciones y mensajes
    // ===================================================================
    console.log('\n\n💬 4. Ãšltimas CONVERSACIONES:');
    console.log('-'.repeat(70));
    
    for (const biz of businesses) {
      const { data: convs, error: convError } = await supabase
        .from('conversations')
        .select('*')
        .eq('business_id', biz.id)
        .order('last_message_at', { ascending: false })
        .limit(3);
      
      if (convError) {
        console.error(`❌ Error en ${biz.business_name}:`, convError);
        continue;
      }
      
      console.log(`\n🏢 ${biz.business_name}:`);
      console.log(`   Total conversaciones: ${convs.length}`);
      
      for (const conv of convs) {
        console.log(`\n   📱 ${conv.customer_name || 'Sin nombre'}:`);
        console.log(`      Número: ${conv.customer_display_number || conv.customer_number}`);
        console.log(`      IA habilitada: ${conv.ai_mode_enabled ? '✅' : '❌'}`);
        console.log(`      Total mensajes: ${conv.total_messages}`);
        console.log(`      Mensajes IA: ${conv.ai_messages}`);
        
        // Últimos 2 mensajes
        const { data: msgs } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conv.id)
          .order('created_at', { ascending: false })
          .limit(2);
        
        if (msgs && msgs.length > 0) {
          console.log(`      Últimos mensajes:`);
          msgs.reverse().forEach(m => {
            const sender = m.sender === 'customer' ? '👤' : m.sender === 'ai' ? '🤖' : '👨‍💼';
            console.log(`      ${sender} ${m.sender}: ${m.content.substring(0, 60)}...`);
            if (m.ai_intent) {
              console.log(`         Intención: ${m.ai_intent}`);
            }
          });
        }
      }
    }
    
    // ===================================================================
    // 5. RECOMENDACIONES
    // ===================================================================
    console.log('\n\n💡 5. RECOMENDACIONES:');
    console.log('-'.repeat(70));
    
    const problemas = [];
    const soluciones = [];
    
    // Verificar si hay negocios sin knowledge
    const sinKnowledge = [];
    for (const biz of businesses) {
      const { data: knowledge } = await supabase
        .from('knowledge_base')
        .select('id')
        .eq('business_id', biz.id);
      
      if (!knowledge || knowledge.length === 0) {
        sinKnowledge.push(biz.business_name);
      }
    }
    
    if (sinKnowledge.length > 0) {
      problemas.push(`❌ Negocios SIN knowledge base: ${sinKnowledge.join(', ')}`);
      soluciones.push('   👉 Agregar FAQs, productos o políticas desde el panel web');
    }
    
    // Verificar IA deshabilitada
    const iaDeshabilitada = businesses.filter(b => !b.ai_enabled);
    if (iaDeshabilitada.length > 0) {
      problemas.push(`❌ IA deshabilitada en: ${iaDeshabilitada.map(b => b.business_name).join(', ')}`);
      soluciones.push('   👉 Habilitar IA desde Settings o directamente en la DB');
    }
    
    // Verificar conversaciones con IA OFF
    for (const biz of businesses) {
      const { data: convsOff } = await supabase
        .from('conversations')
        .select('id, customer_name')
        .eq('business_id', biz.id)
        .eq('ai_mode_enabled', false);
      
      if (convsOff && convsOff.length > 0) {
        problemas.push(`⚠️ ${biz.business_name} tiene ${convsOff.length} conversaciones con IA OFF`);
        soluciones.push('   👉 Activar IA en cada conversación desde el panel');
      }
    }
    
    if (problemas.length === 0) {
      console.log('\n✅ TODO PARECE CORRECTO');
      console.log('\nSi aún así la IA no usa el conocimiento, verifica:');
      console.log('1. Los logs del backend al recibir mensajes');
      console.log('2. Que el archivo claude.service.js tenga el fix aplicado');
      console.log('3. Que las búsquedas retornen resultados (ver sección 3)');
    } else {
      console.log('\n⚠️ PROBLEMAS DETECTADOS:\n');
      problemas.forEach(p => console.log(p));
      console.log('\n💡 SOLUCIONES:\n');
      soluciones.forEach(s => console.log(s));
    }
    
    // ===================================================================
    // 6. VALIDAR ARCHIVO claude.service.js
    // ===================================================================
    console.log('\n\n🔧 6. VERIFICAR ARCHIVO claude.service.js:');
    console.log('-'.repeat(70));
    console.log('\n⚠️ IMPORTANTE: Verifica manualmente que en tu archivo:');
    console.log('backend/src/services/claude.service.js\n');
    console.log('La línea ~103 tenga:');
    console.log('✅ CORRECTO:');
    console.log('   const relevantKnowledge = await this.searchKnowledge(businessId, userMessage);');
    console.log('\n❌ INCORRECTO (si tiene esto, está el bug):');
    console.log('   const relevantKnowledge = await this.searchKnowledge(userMessage);');
    console.log('\nSi tiene el bug, descarga el archivo corregido desde:');
    console.log('outputs/claude.service.js');
    
  } catch (error) {
    console.error('\n❌ ERROR FATAL:', error);
  }
  
  console.log('\n' + '='.repeat(70));
  console.log('✅ DIAGNÃ"STICO COMPLETADO');
  console.log('='.repeat(70));
  console.log('\n');
}

// Ejecutar diagnóstico
diagnostico();