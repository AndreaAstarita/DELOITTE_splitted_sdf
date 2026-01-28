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
	function CreateNetSuitePO(requestBody) {
        log.debug('Post body', requestBody);
        log.debug(record.Type.PURCHASE_ORDER);
        
        var newPO = record.create({
            type: record.Type.PURCHASE_ORDER,
            isDynamic: true
        });

        newPO.setValue({ fieldId: 'entity', value: requestBody.entity.internalId });
        newPO.setValue({ fieldId: 'subsidiary', value: requestBody.subsidiary.internalId });
        newPO.setValue({ fieldId: 'customform', value: requestBody.customform.internalId });
        newPO.setValue({ fieldId: 'currency', value: requestBody.currency.internalId });
        newPO.setValue({ fieldId: 'memo', value: requestBody.memo });
        newPO.setValue({ fieldId: 'approvalstatus', value: requestBody.approvalstatus});
        newPO.setValue({ fieldId: 'trandate', value: new Date(requestBody.tranDate) });
        
        var trandate = new Date(requestBody.tranDate);
        log.debug({
        		title:'trandate', 
        		details: trandate
        		});
        /*
        log.debug({
    		title:'newPO.trandate', 
    		details: newPO.setValue({ fieldId: 'trandate', value: new Date(requestBody.tranDate) })
    		});
        */
        
        
        
        newPO.selectNewLine({
            sublistId: 'item'
        });


        var items = requestBody.items

        items.forEach(function (item) {
        	newPO.setCurrentSublistValue({
                sublistId: 'item',
                fieldId: 'item',
                value: item.item.internalId
            });

        	newPO.setCurrentSublistValue({
                sublistId: 'item',
                fieldId: 'quantity',
                value: item.quantity
            });

        	newPO.setCurrentSublistValue({
                sublistId: 'item',
                fieldId: 'taxcode',
                value: item.taxcode.internalId
            });
        	newPO.commitLine({
                sublistId: 'item'
            });

        });
        log.debug('newPO: ', newPO);
        var id = newPO.save({});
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
     * Function called upon sending a POST request to the RESTlet.
     *
     * @param {string | Object} requestBody - The HTTP request body; request body will be passed into function as a string when request Content-Type is 'text/plain'
     * or parsed into an Object when request Content-Type is 'application/json' (in which case the body must be a valid JSON)
     * @returns {string | Object} HTTP response body; return string when request Content-Type is 'text/plain'; return Object when request Content-Type is 'application/json'
     * @since 2015.2
     */
    function doPost(requestBody) {
    	var PO = CreateNetSuitePO(requestBody);
        if (PO.success) {
            log.debug('PO: ', PO);
            return PO;
        } else {
            log.debug('PO: ', 'Fail');
            return PO;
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
