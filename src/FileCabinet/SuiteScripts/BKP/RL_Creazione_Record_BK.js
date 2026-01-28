/**
 * @NApiVersion 2.x
 * @NScriptType Restlet
 * @NModuleScope SameAccount
 */
define(['N/log', 'N/record'],
/**
 * @param {log} log
 * @param {record} record
 */
		
function(log, record) {
   
	// Funzione di creazione dei record:
	function CreateNetSuiteRecord(requestBody,recty) {
        log.debug('Post body', requestBody);
        //log.debug(record.Type.CUSTOMER);
        
        if(requestBody.create_edit == 'create'){
        	var REC = record.create({
                type: recty,
                isDynamic: true
            });
        } // FINE CREAZIONE
		else if(requestBody.create_edit == 'edit'){       	
        	var REC = record.load({
        	    type: recty,
        	    id: requestBody.internalId,
        	    isDynamic: true,
        	});

        	// Per un eventuale record custom
        	/*
        	   var newFeatureRecord = record.load({
        	    type: 'customrecord_feature',
        	       id: 1,
        	       isDynamic: true
        	   });
        	 */     
		} // FINE MODIFICA
       
        // var jsonstring = JSON.parse(requestBody);
        
        for (var key in requestBody) {
            log.debug({
        		title:key, 
        		details: requestBody[key]
        		});
            
            // LE PARENTESI QUADRE '[' IN UN JSON INDICANO UN SOTTOGRUPREC DI CAMPI E DI CONSEGUENZA DEI CAMPI DI LINEA
            // QUINDI RECNGO LA CONDIZIONE CHE DIFFERENZIA I CAMPI TESTATA DAI CAMPI DI LINEA
            if(JSON.stringify(requestBody[key]).indexOf('[') == -1){
            	// ALL'INTERNO C� UNA CONDIZIONE SULLE PARENTESI GRAFFE '{' CHE INDICANO QUEI CAMPI SOGGETTI A DELLE LISTE,
            	// I QUALI VANNO IDENTIFICATI CON UN INTERNAL_ID
            	if(JSON.stringify(requestBody[key]).indexOf('{') == -1 && key != 'trandate'){
                	REC.setValue({ fieldId: key, value: requestBody[key] });
                	log.debug({
                		title: key, 
                		details: REC.getValue({ fieldId: key})
            		});
                }else if(JSON.stringify(requestBody[key]).indexOf('{') != -1){
                	REC.setValue({ fieldId: key, value: requestBody[key].internalId });
                // ECCEZIONE VIENE FATTA PER IL CAMREC DATA: ad esso deve essere associata la funzione data
                }else if(key == 'trandate'){
                	REC.setValue({ fieldId: key, value: new Date(requestBody[key]) });
                	log.debug({
                		title:'Data inserita nel sistema: ', 
                		details: REC.getValue({ fieldId: key})
                		});
                }
            } 
            else {
            	REC.selectNewLine({
                    sublistId: key
                });

                var lines = requestBody[key]

                log.debug({
            		title:'Cominciano gli items', 
            		});
                
                // CICLO SULLE LINEE:
                lines.forEach(function (item) {
                	// CICLO SUGLI ELEMENTI DELLA SINGOLA LINEA:
                	for (var lineakey in item){
                		log.debug({
                    		title: lineakey, 
                    		details: item[lineakey]
                    		});
                		// CONDIZIONE PER I CAMPI DI TIPO LISTA
                		if(JSON.stringify(item[lineakey]).indexOf('{') == -1){
                			REC.setCurrentSublistValue({
                                sublistId: key,
                                fieldId: lineakey,
                                value: item[lineakey]
                            });
                			
                		}else{
                			REC.setCurrentSublistValue({
                                sublistId: key,
                                fieldId: lineakey,
                                value: item[lineakey].internalId
                            });
                			
                		}
                		
                	} // FINE CAMPI DEGLI ITEMS
                	
                	REC.commitLine({
                        sublistId: key
                    });

                });
            } // FINE ITEMS
            
            
            
        } // FINE ASSEGNAZIONE CAMPI
       
        log.debug('REC: ', REC);
        var id = REC.save({});
        log.debug('record save with id', id);

        return { internalId: id, success: true };
    }
	
	
    /**
     * Function called upon sending a GET request to the RESTlet.
     *
     * @param {Object} requestParams - Parameters from HTTP request URL; parameters will be passed into function as an Object (for all supported content types)
     * @returns {string | Object} HTTP response body; return string when request Content-Type is 'text/plain'; return Object when request Content-Type is 'application/json'
     * @since 2015.1
     */
    function doGet(requestParams) {

    }

    /**
     * Function called upon sending a PUT request to the RESTlet.
     *
     * @param {string | Object} requestBody - The HTTP request body; request body will be passed into function as a string when request Content-Type is 'text/plain'
     * or parsed into an Object when request Content-Type is 'application/json' (in which case the body must be a valid JSON)
     * @returns {string | Object} HTTP response body; return string when request Content-Type is 'text/plain'; return Object when request Content-Type is 'application/json'
     * @since 2015.2
     */
    function doPut(requestBody) {

    }


    /**
     * Function called upon sending a RECST request to the RESTlet.
     *
     * @param {string | Object} requestBody - The HTTP request body; request body will be passed into function as a string when request Content-Type is 'text/plain'
     * or parsed into an Object when request Content-Type is 'application/json' (in which case the body must be a valid JSON)
     * @returns {string | Object} HTTP response body; return string when request Content-Type is 'text/plain'; return Object when request Content-Type is 'application/json'
     * @since 2015.2
     */
    function doPost(requestBody) {
    	var REC = CreateNetSuiteRecord(requestBody,"customer");
        if (REC.success) {
            log.debug('REC: ', REC);
            return REC;
        } else {
            log.debug('REC: ', 'Fail');
            return REC;
        }
    }
    

    /**
     * Function called upon sending a DELETE request to the RESTlet.
     *
     * @param {Object} requestParams - Parameters from HTTP request URL; parameters will be passed into function as an Object (for all supported content types)
     * @returns {string | Object} HTTP response body; return string when request Content-Type is 'text/plain'; return Object when request Content-Type is 'application/json'
     * @since 2015.2
     */
    function doDelete(requestParams) {

    }

    return {
        /*'get': doGet,
        put: doPut,*/
        post: doPost/*,
        'delete': doDelete */
    };
    
});
